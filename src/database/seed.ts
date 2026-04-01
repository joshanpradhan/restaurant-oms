/**
 * Seed script — run with:
 *   npx ts-node src/database/seed.ts
 *
 * Requires DB_* environment variables (or a .env file) to be set.
 */
import "dotenv/config";
import "reflect-metadata";
import * as bcrypt from "bcrypt";
import { DataSource } from "typeorm";
import { MenuCategory } from "../modules/menu/entities/menu-category.entity";
import { MenuItem } from "../modules/menu/entities/menu-item.entity";
import { RestaurantTable } from "../modules/tables/entities/table.entity";
import { User, UserRole } from "../modules/users/entities/user.entity";
import { Order } from "../modules/orders/entities/order.entity";
import { OrderItem } from "../modules/orders/entities/order-item.entity";

const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST ?? "localhost",
  port: parseInt(process.env.DB_PORT ?? "5432", 10),
  username: process.env.DB_USERNAME ?? "postgres",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME ?? "restaurant_oms",
  entities: [User, RestaurantTable, MenuCategory, MenuItem, Order, OrderItem],
  synchronize: true,
});

async function seed(): Promise<void> {
  await AppDataSource.initialize();
  console.log("📦 Connected to database");

  const userRepo = AppDataSource.getRepository(User);
  const tableRepo = AppDataSource.getRepository(RestaurantTable);
  const categoryRepo = AppDataSource.getRepository(MenuCategory);
  const itemRepo = AppDataSource.getRepository(MenuItem);

  // ── Users ────────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash("password123", 10);

  const users = await userRepo.save(
    userRepo.create([
      {
        name: "Admin User",
        email: "admin@restaurant.com",
        password: passwordHash,
        role: UserRole.ADMIN,
      },
      {
        name: "Manager Sam",
        email: "manager@restaurant.com",
        password: passwordHash,
        role: UserRole.MANAGER,
      },
      {
        name: "Waiter Alice",
        email: "waiter@restaurant.com",
        password: passwordHash,
        role: UserRole.WAITER,
      },
      {
        name: "Chef Marco",
        email: "kitchen@restaurant.com",
        password: passwordHash,
        role: UserRole.KITCHEN,
      },
    ]),
  );
  console.log(`✅ Created ${users.length} users`);

  // ── Tables ───────────────────────────────────────────────────────────────
  const tableData = [
    { number: 1, capacity: 2, location: "Window" },
    { number: 2, capacity: 2, location: "Window" },
    { number: 3, capacity: 4, location: "Main Hall" },
    { number: 4, capacity: 4, location: "Main Hall" },
    { number: 5, capacity: 6, location: "Main Hall" },
    { number: 6, capacity: 6, location: "Patio" },
    { number: 7, capacity: 8, location: "Private Room" },
    { number: 8, capacity: 10, location: "Private Room" },
  ];

  const tables = await tableRepo.save(tableRepo.create(tableData));
  console.log(`✅ Created ${tables.length} tables`);

  // ── Menu Categories ───────────────────────────────────────────────────────
  const categories = await categoryRepo.save(
    categoryRepo.create([
      {
        name: "Starters",
        description: "Appetisers & small plates",
        sortOrder: 1,
      },
      { name: "Mains", description: "Main course dishes", sortOrder: 2 },
      { name: "Burgers", description: "Gourmet burgers", sortOrder: 3 },
      { name: "Pasta", description: "Fresh pasta dishes", sortOrder: 4 },
      { name: "Salads", description: "Fresh & healthy salads", sortOrder: 5 },
      { name: "Desserts", description: "Sweet treats", sortOrder: 6 },
      { name: "Beverages", description: "Drinks & refreshments", sortOrder: 7 },
    ]),
  );
  console.log(`✅ Created ${categories.length} categories`);

  const [starters, mains, burgers, pasta, salads, desserts, beverages] =
    categories;

  // ── Menu Items ────────────────────────────────────────────────────────────
  const items = await itemRepo.save(
    itemRepo.create([
      // Starters
      {
        name: "Garlic Bread",
        price: 4.5,
        category: starters,
        prepTimeMinutes: 8,
        description: "Toasted sourdough with herb butter",
      },
      {
        name: "Bruschetta",
        price: 6.0,
        category: starters,
        prepTimeMinutes: 10,
        description: "Fresh tomato & basil on grilled bread",
      },
      {
        name: "Calamari Fritti",
        price: 9.5,
        category: starters,
        prepTimeMinutes: 12,
        allergens: "Shellfish, Gluten",
      },
      {
        name: "Soup of the Day",
        price: 7.0,
        category: starters,
        prepTimeMinutes: 5,
        description: "Ask your waiter for today's soup",
      },
      // Mains
      {
        name: "Grilled Salmon",
        price: 22.0,
        category: mains,
        prepTimeMinutes: 20,
        isFeatured: true,
        allergens: "Fish",
      },
      {
        name: "Ribeye Steak 300g",
        price: 34.0,
        category: mains,
        prepTimeMinutes: 25,
        isFeatured: true,
        description: "Served with fries & seasonal veg",
      },
      {
        name: "Chicken Milanese",
        price: 18.0,
        category: mains,
        prepTimeMinutes: 18,
        allergens: "Gluten, Egg",
      },
      {
        name: "Vegetable Stir-Fry",
        price: 15.0,
        category: mains,
        prepTimeMinutes: 12,
        description: "Seasonal vegetables, soy glaze, jasmine rice",
      },
      // Burgers
      {
        name: "Classic Smash",
        price: 14.0,
        category: burgers,
        prepTimeMinutes: 15,
        allergens: "Gluten, Dairy",
      },
      {
        name: "BBQ Bacon Stack",
        price: 16.5,
        category: burgers,
        prepTimeMinutes: 17,
        isFeatured: true,
        allergens: "Gluten, Dairy",
      },
      {
        name: "Mushroom Swiss",
        price: 15.0,
        category: burgers,
        prepTimeMinutes: 15,
        allergens: "Gluten, Dairy",
      },
      {
        name: "Crispy Chicken",
        price: 14.5,
        category: burgers,
        prepTimeMinutes: 16,
        allergens: "Gluten, Egg",
      },
      // Pasta
      {
        name: "Spaghetti Carbonara",
        price: 14.0,
        category: pasta,
        prepTimeMinutes: 15,
        allergens: "Gluten, Egg, Dairy",
      },
      {
        name: "Penne Arrabbiata",
        price: 12.5,
        category: pasta,
        prepTimeMinutes: 12,
      },
      {
        name: "Tagliatelle Bolognese",
        price: 15.0,
        category: pasta,
        prepTimeMinutes: 15,
        allergens: "Gluten",
      },
      {
        name: "Gnocchi al Pesto",
        price: 13.5,
        category: pasta,
        prepTimeMinutes: 12,
        allergens: "Gluten, Nuts, Dairy",
      },
      // Salads
      {
        name: "Caesar Salad",
        price: 11.0,
        category: salads,
        prepTimeMinutes: 8,
        allergens: "Egg, Dairy, Gluten, Fish",
      },
      {
        name: "Greek Salad",
        price: 10.5,
        category: salads,
        prepTimeMinutes: 7,
        allergens: "Dairy",
      },
      {
        name: "Quinoa Power Bowl",
        price: 12.0,
        category: salads,
        prepTimeMinutes: 8,
      },
      // Desserts
      {
        name: "Tiramisu",
        price: 7.5,
        category: desserts,
        prepTimeMinutes: 5,
        allergens: "Egg, Dairy, Gluten",
      },
      {
        name: "Crème Brûlée",
        price: 7.0,
        category: desserts,
        prepTimeMinutes: 5,
        allergens: "Egg, Dairy",
      },
      {
        name: "Chocolate Fondant",
        price: 8.5,
        category: desserts,
        prepTimeMinutes: 14,
        isFeatured: true,
        allergens: "Egg, Dairy, Gluten",
      },
      // Beverages
      {
        name: "Still Water 500ml",
        price: 2.5,
        category: beverages,
        prepTimeMinutes: 1,
      },
      {
        name: "Sparkling Water 500ml",
        price: 2.5,
        category: beverages,
        prepTimeMinutes: 1,
      },
      {
        name: "Soft Drink",
        price: 3.0,
        category: beverages,
        prepTimeMinutes: 1,
      },
      {
        name: "Freshly Squeezed OJ",
        price: 4.5,
        category: beverages,
        prepTimeMinutes: 3,
      },
      { name: "Espresso", price: 3.0, category: beverages, prepTimeMinutes: 3 },
      {
        name: "Cappuccino",
        price: 4.0,
        category: beverages,
        prepTimeMinutes: 4,
        allergens: "Dairy",
      },
      {
        name: "House Red Wine",
        price: 6.5,
        category: beverages,
        prepTimeMinutes: 1,
      },
      {
        name: "House White Wine",
        price: 6.5,
        category: beverages,
        prepTimeMinutes: 1,
      },
    ]),
  );
  console.log(`✅ Created ${items.length} menu items`);

  await AppDataSource.destroy();
  console.log("\n🎉 Seed complete! Login with:");
  console.log("   admin@restaurant.com  / password123  (admin)");
  console.log("   manager@restaurant.com / password123 (manager)");
  console.log("   waiter@restaurant.com  / password123 (waiter)");
  console.log("   kitchen@restaurant.com / password123 (kitchen)");
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
