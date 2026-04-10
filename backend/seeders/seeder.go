package seeders

import (
	"log"

	"invoice-generator/models"

	"gorm.io/gorm"
)

// SeedItems seeds the items table with dummy master data
func SeedItems(db *gorm.DB) {
	// Check if items already exist
	var count int64
	db.Model(&models.Item{}).Count(&count)
	if count > 0 {
		log.Println("Items table already seeded, skipping...")
		return
	}

	items := []models.Item{
		{Code: "BRG-001", Name: "Laptop ASUS ROG Strix", Price: 18500000},
		{Code: "BRG-002", Name: "Monitor LG 27 inch 4K", Price: 5200000},
		{Code: "BRG-003", Name: "Keyboard Mechanical RGB", Price: 1250000},
		{Code: "BRG-004", Name: "Mouse Gaming Logitech", Price: 850000},
		{Code: "BRG-005", Name: "Headset Wireless Sony", Price: 2100000},
		{Code: "BRG-006", Name: "Webcam Logitech C920", Price: 1500000},
		{Code: "BRG-007", Name: "SSD Samsung 1TB NVMe", Price: 1800000},
		{Code: "BRG-008", Name: "RAM DDR5 16GB Kit", Price: 1350000},
		{Code: "BRG-009", Name: "PSU Corsair 750W Gold", Price: 1650000},
		{Code: "BRG-010", Name: "Casing PC ATX Tempered Glass", Price: 950000},
		{Code: "BRG-011", Name: "Kabel HDMI 2.1 3 Meter", Price: 175000},
		{Code: "BRG-012", Name: "USB Hub 7 Port", Price: 320000},
		{Code: "BRG-013", Name: "Mousepad XL Desk Mat", Price: 185000},
		{Code: "BRG-014", Name: "Speaker Bluetooth JBL", Price: 780000},
		{Code: "BRG-015", Name: "Cooling Pad Laptop", Price: 250000},
	}

	result := db.Create(&items)
	if result.Error != nil {
		log.Printf("Failed to seed items: %v", result.Error)
		return
	}

	log.Printf("Successfully seeded %d items", len(items))
}
