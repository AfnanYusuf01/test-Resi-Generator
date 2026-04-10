package models

import (
	"time"
)

// Item represents a master item in the catalog
type Item struct {
	ID        uint      `gorm:"primaryKey;autoIncrement" json:"id"`
	Code      string    `gorm:"type:varchar(50);uniqueIndex;not null" json:"code"`
	Name      string    `gorm:"type:varchar(255);not null" json:"name"`
	Price     float64   `gorm:"type:decimal(15,2);not null" json:"price"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// Invoice represents the invoice header
type Invoice struct {
	ID            uint            `gorm:"primaryKey;autoIncrement" json:"id"`
	InvoiceNumber string          `gorm:"type:varchar(100);uniqueIndex;not null" json:"invoice_number"`
	SenderName    string          `gorm:"type:varchar(255);not null" json:"sender_name"`
	SenderAddress string          `gorm:"type:text;not null" json:"sender_address"`
	ReceiverName  string          `gorm:"type:varchar(255);not null" json:"receiver_name"`
	GrandTotal    float64         `gorm:"type:decimal(15,2);default:0" json:"grand_total"`
	CreatedBy     string          `gorm:"type:varchar(100)" json:"created_by"`
	CreatedAt     time.Time       `json:"created_at"`
	UpdatedAt     time.Time       `json:"updated_at"`
	Details       []InvoiceDetail `gorm:"foreignKey:InvoiceID;constraint:OnDelete:CASCADE" json:"details"`
}

// InvoiceDetail represents each line item in the invoice
type InvoiceDetail struct {
	ID        uint    `gorm:"primaryKey;autoIncrement" json:"id"`
	InvoiceID uint    `gorm:"not null;index" json:"invoice_id"`
	ItemID    uint    `gorm:"not null" json:"item_id"`
	Quantity  int     `gorm:"not null" json:"quantity"`
	Price     float64 `gorm:"type:decimal(15,2);not null" json:"price"`
	Subtotal  float64 `gorm:"type:decimal(15,2);not null" json:"subtotal"`
	Item      Item    `gorm:"foreignKey:ItemID" json:"item"`
}
