package handlers

import (
	"bytes"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"time"

	"invoice-generator/models"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
)

// InvoiceItemRequest represents a single item in the invoice request
type InvoiceItemRequest struct {
	ItemID   uint    `json:"item_id"`
	Code     string  `json:"code"`
	Quantity int     `json:"quantity"`
	Price    float64 `json:"price"`    // Not trusted - will be recalculated
	Subtotal float64 `json:"subtotal"` // Not trusted - will be recalculated
}

// CreateInvoiceRequest represents the payload for creating an invoice
type CreateInvoiceRequest struct {
	SenderName    string               `json:"sender_name"`
	SenderAddress string               `json:"sender_address"`
	ReceiverName  string               `json:"receiver_name"`
	Items         []InvoiceItemRequest `json:"items"`
	GrandTotal    float64              `json:"grand_total"` // Not trusted
}

// CreateInvoice handles POST /api/invoices with zero-trust logic and ACID transactions
func CreateInvoice(db *gorm.DB) fiber.Handler {
	return func(c *fiber.Ctx) error {
		var req CreateInvoiceRequest
		if err := c.BodyParser(&req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"success": false,
				"message": "Format request tidak valid",
			})
		}

		// Validate required fields
		if req.SenderName == "" || req.SenderAddress == "" || req.ReceiverName == "" {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"success": false,
				"message": "Nama pengirim, alamat pengirim, dan nama penerima wajib diisi",
			})
		}

		if len(req.Items) == 0 {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"success": false,
				"message": "Minimal harus ada 1 barang",
			})
		}

		// Validate each item has quantity > 0
		for i, item := range req.Items {
			if item.Quantity <= 0 {
				return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
					"success": false,
					"message": fmt.Sprintf("Quantity barang ke-%d harus lebih dari 0", i+1),
				})
			}
			if item.ItemID == 0 {
				return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
					"success": false,
					"message": fmt.Sprintf("Item ID barang ke-%d tidak valid", i+1),
				})
			}
		}

		// Get user info from JWT context
		username, _ := c.Locals("username").(string)

		// Generate invoice number
		invoiceNumber := generateInvoiceNumber()

		var invoice models.Invoice

		// Use database transaction (ACID)
		err := db.Transaction(func(tx *gorm.DB) error {
			// ZERO-TRUST: Recalculate all prices from database
			var grandTotal float64
			var details []models.InvoiceDetail

			for _, reqItem := range req.Items {
				// Fetch the actual price from the database - NEVER trust frontend
				var masterItem models.Item
				if err := tx.First(&masterItem, reqItem.ItemID).Error; err != nil {
					return fmt.Errorf("barang dengan ID %d tidak ditemukan", reqItem.ItemID)
				}

				// Calculate subtotal using the trusted price from DB
				actualPrice := masterItem.Price
				subtotal := actualPrice * float64(reqItem.Quantity)
				grandTotal += subtotal

				details = append(details, models.InvoiceDetail{
					ItemID:   reqItem.ItemID,
					Quantity: reqItem.Quantity,
					Price:    actualPrice, // Snapshot the price at transaction time
					Subtotal: subtotal,
				})
			}

			// Step 1: Insert Invoice Header
			invoice = models.Invoice{
				InvoiceNumber: invoiceNumber,
				SenderName:    req.SenderName,
				SenderAddress: req.SenderAddress,
				ReceiverName:  req.ReceiverName,
				GrandTotal:    grandTotal,
				CreatedBy:     username,
			}

			if err := tx.Create(&invoice).Error; err != nil {
				return fmt.Errorf("gagal membuat invoice: %v", err)
			}

			// Step 2: Insert Invoice Details
			for i := range details {
				details[i].InvoiceID = invoice.ID
			}

			if err := tx.Create(&details).Error; err != nil {
				return fmt.Errorf("gagal membuat detail invoice: %v", err)
			}

			// Reload invoice with details and item info
			invoice.Details = details

			return nil
		})

		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"success": false,
				"message": err.Error(),
			})
		}

		// Reload invoice with all relations for response
		db.Preload("Details.Item").First(&invoice, invoice.ID)

		// BONUS: Send webhook notification asynchronously
		go sendWebhookNotification(invoice)

		return c.Status(fiber.StatusCreated).JSON(fiber.Map{
			"success": true,
			"message": "Invoice berhasil dibuat",
			"data":    invoice,
		})
	}
}

// GetInvoices returns all invoices
func GetInvoices(db *gorm.DB) fiber.Handler {
	return func(c *fiber.Ctx) error {
		var invoices []models.Invoice
		result := db.Preload("Details.Item").Order("created_at DESC").Find(&invoices)
		if result.Error != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"success": false,
				"message": "Gagal mengambil data invoice",
			})
		}

		return c.JSON(fiber.Map{
			"success": true,
			"data":    invoices,
		})
	}
}

// GetInvoiceDetail returns a single invoice by ID
func GetInvoiceDetail(db *gorm.DB) fiber.Handler {
	return func(c *fiber.Ctx) error {
		id := c.Params("id")

		var invoice models.Invoice
		result := db.Preload("Details.Item").First(&invoice, id)
		if result.Error != nil {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
				"success": false,
				"message": "Invoice tidak ditemukan",
			})
		}

		return c.JSON(fiber.Map{
			"success": true,
			"data":    invoice,
		})
	}
}

// generateInvoiceNumber creates a unique invoice number
func generateInvoiceNumber() string {
	now := time.Now()
	return fmt.Sprintf("INV-%s-%d", now.Format("20060102150405"), now.UnixMilli()%10000)
}

// sendWebhookNotification sends an async webhook notification after invoice creation
func sendWebhookNotification(invoice models.Invoice) {
	webhookURL := os.Getenv("WEBHOOK_URL")
	if webhookURL == "" {
		webhookURL = "https://webhook.site/test-webhook"
	}

	payload := map[string]interface{}{
		"event":          "invoice.created",
		"invoice_number": invoice.InvoiceNumber,
		"sender_name":    invoice.SenderName,
		"receiver_name":  invoice.ReceiverName,
		"grand_total":    invoice.GrandTotal,
		"created_by":     invoice.CreatedBy,
		"created_at":     invoice.CreatedAt.Format(time.RFC3339),
		"items_count":    len(invoice.Details),
	}

	jsonPayload, err := json.Marshal(payload)
	if err != nil {
		log.Printf("Webhook: Failed to marshal payload: %v", err)
		return
	}

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Post(webhookURL, "application/json", bytes.NewBuffer(jsonPayload))
	if err != nil {
		log.Printf("Webhook: Failed to send notification: %v", err)
		return
	}
	defer resp.Body.Close()

	log.Printf("Webhook: Notification sent successfully (status: %d) for invoice %s", resp.StatusCode, invoice.InvoiceNumber)
}
