package handlers

import (
	"invoice-generator/models"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
)

// GetItems handles GET /api/items?code={kode} - public endpoint for item lookup
func GetItems(db *gorm.DB) fiber.Handler {
	return func(c *fiber.Ctx) error {
		code := c.Query("code")

		if code == "" {
			// Return all items if no code specified
			var items []models.Item
			result := db.Order("code ASC").Find(&items)
			if result.Error != nil {
				return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
					"success": false,
					"message": "Gagal mengambil data barang",
				})
			}
			return c.JSON(fiber.Map{
				"success": true,
				"data":    items,
			})
		}

		// Search items by code (partial match)
		var items []models.Item
		result := db.Where("code ILIKE ?", "%"+code+"%").Order("code ASC").Find(&items)
		if result.Error != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"success": false,
				"message": "Gagal mengambil data barang",
			})
		}

		return c.JSON(fiber.Map{
			"success": true,
			"data":    items,
		})
	}
}
