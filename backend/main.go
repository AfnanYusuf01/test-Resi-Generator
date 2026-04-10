package main

import (
	"fmt"
	"log"
	"os"

	"invoice-generator/config"
	"invoice-generator/handlers"
	"invoice-generator/middleware"
	"invoice-generator/models"
	"invoice-generator/seeders"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/joho/godotenv"
)

func main() {
	// Load .env file (ignore error if not found, e.g. in Docker)
	_ = godotenv.Load()

	// Connect to database
	db, err := config.ConnectDB()
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	// Auto-migrate models
	err = db.AutoMigrate(&models.Item{}, &models.Invoice{}, &models.InvoiceDetail{})
	if err != nil {
		log.Fatalf("Failed to auto-migrate: %v", err)
	}
	log.Println("Database migrated successfully")

	// Seed data
	seeders.SeedItems(db)

	// Create Fiber app
	app := fiber.New(fiber.Config{
		ErrorHandler: func(c *fiber.Ctx, err error) error {
			code := fiber.StatusInternalServerError
			if e, ok := err.(*fiber.Error); ok {
				code = e.Code
			}
			return c.Status(code).JSON(fiber.Map{
				"success": false,
				"message": err.Error(),
			})
		},
	})

	// Middleware
	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins: "*",
		AllowHeaders: "Origin, Content-Type, Accept, Authorization",
		AllowMethods: "GET, POST, PUT, DELETE, OPTIONS",
	}))

	// Routes
	api := app.Group("/api")

	// Public routes
	api.Post("/login", handlers.Login)
	api.Get("/items", handlers.GetItems(db))

	// Protected routes
	protected := api.Group("", middleware.JWTMiddleware())
	protected.Post("/invoices", handlers.CreateInvoice(db))
	protected.Get("/invoices", handlers.GetInvoices(db))
	protected.Get("/invoices/:id", handlers.GetInvoiceDetail(db))

	// Start server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("Server starting on port %s", port)
	log.Fatal(app.Listen(fmt.Sprintf(":%s", port)))
}
