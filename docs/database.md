# FoodOrder Database Schema (Stage 1)

PostgreSQL managed with Prisma ORM (`backend/prisma/schema.prisma`).

## Core Models

| Model | Purpose | Key Constraints & Notes |
| --- | --- | --- |
| `User` | Customers, Restaurant Owners, Admins | Unique `email`, `UserRole` enum, indexed `role` and `isActive` |
| `Restaurant` | Storefronts owned by `RESTAURANT_OWNER` | Unique `slug`, `Decimal(12,2)` `deliveryFee`, `ownerId` FK |
| `Category` | Food categories managed by Admin | Unique `name` and `slug` |
| `MenuItem` | Dishes belonging to a restaurant & category | `Decimal(12,2)` `price`, `stock` integer, `isAvailable` boolean |
| `Cart` | Active single-restaurant cart per user | Unique `userId`, optional `restaurantId` FK |
| `CartItem` | Line items inside a cart | Unique `[cartId, menuItemId]` |
| `Order` | Single-restaurant customer order | Unique `orderNumber`, `Decimal(12,2)` `subtotal`, `deliveryFee`, `totalAmount` |
| `OrderItem` | Immutable order item snapshot | Stores `itemName`, `unitPrice`, and `subtotal` snapshots |
| `Payment` | Simulated payment record per order | Unique `orderId` and `transactionRef`, `Decimal(12,2)` `amount` |
| `Review` | Customer order rating & feedback | Unique `orderId`, linked to `userId` and `restaurantId` |
