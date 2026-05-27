import { PrismaClient, Role, HotelStatus, RoomType } from "@prisma/client";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

dotenv.config();

const prisma = new PrismaClient();

async function seed() {
  console.log("🌱 Seeding StayHub database (PostgreSQL)...\n");

  // ── Clear all tables (order matters due to FK constraints) ────────
  await prisma.wishlist.deleteMany();
  await prisma.review.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.room.deleteMany();
  await prisma.hotel.deleteMany();
  await prisma.user.deleteMany();
  console.log("🗑️  Cleared existing data");

  // ── Users ─────────────────────────────────────────────────────────
  const [adminPass, ownerPass, userPass] = await Promise.all([
    bcrypt.hash("Admin@123", 12),
    bcrypt.hash("Owner@123", 12),
    bcrypt.hash("User@123",  12),
  ]);

  const [adminUser, ownerUser, customerUser] = await Promise.all([
    prisma.user.create({ data: { name: "Super Admin",  email: "admin@stayhub.com", password: adminPass, role: "admin"    as Role } }),
    prisma.user.create({ data: { name: "Rajiv Sharma", email: "owner@stayhub.com", password: ownerPass, role: "owner"    as Role } }),
    prisma.user.create({ data: { name: "Priya Mehta",  email: "user@stayhub.com",  password: userPass,  role: "customer" as Role } }),
  ]);
  console.log("👤 Created 3 users");

  // ── Hotels ────────────────────────────────────────────────────────
  const hotelsData: {
    name: string; description: string; city: string; state: string;
    country: string; address: string; starRating: number; status: HotelStatus;
    avgRating: number; reviewCount: number; images: string[];
    amenities: string[]; tags: string[];
    checkInTime: string; checkOutTime: string;
    cancellation: string; petsAllowed: boolean; smokingAllowed: boolean;
  }[] = [
    {
      name:        "The Grand Palace Mumbai",
      description: "Experience unparalleled luxury at The Grand Palace, Mumbai's most iconic 5-star hotel overlooking the Arabian Sea. Every detail has been crafted to perfection.",
      city: "Mumbai", state: "Maharashtra", country: "India",
      address:     "Marine Drive, Mumbai 400020",
      starRating:  5, status: "approved", avgRating: 4.8, reviewCount: 312,
      images:      ["https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800"],
      amenities:   ["wifi","pool","gym","spa","restaurant","bar","room_service","parking","ac"],
      tags:        ["luxury","beachfront","business","romantic"],
      checkInTime: "14:00", checkOutTime: "11:00",
      cancellation:"Free cancellation up to 48 hours before check-in.",
      petsAllowed: false, smokingAllowed: false,
    },
    {
      name:        "Haveli Heritage Jaipur",
      description: "Step into royalty at Haveli Heritage, a restored 18th-century palace in the heart of Jaipur. Authentic Rajasthani architecture meets modern comforts.",
      city: "Jaipur", state: "Rajasthan", country: "India",
      address:     "Hawa Mahal Road, Jaipur 302002",
      starRating:  4, status: "approved", avgRating: 4.6, reviewCount: 198,
      images:      ["https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=800"],
      amenities:   ["wifi","pool","spa","restaurant","parking","ac"],
      tags:        ["heritage","culture","romantic","pink-city"],
      checkInTime: "13:00", checkOutTime: "11:00",
      cancellation:"Free cancellation up to 24 hours before check-in.",
      petsAllowed: false, smokingAllowed: false,
    },
    {
      name:        "Azure Goa Beach Resort",
      description: "Wake up to the sound of waves at Azure, Goa's premier beachfront resort. Infinity pool, water sports, and world-class dining await you.",
      city: "Goa", state: "Goa", country: "India",
      address:     "Calangute Beach Road, Goa 403516",
      starRating:  5, status: "approved", avgRating: 4.7, reviewCount: 445,
      images:      ["https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800"],
      amenities:   ["wifi","pool","gym","spa","restaurant","bar","beach_access","parking","ac"],
      tags:        ["beach","resort","party","watersports"],
      checkInTime: "14:00", checkOutTime: "12:00",
      cancellation:"Free cancellation up to 72 hours before check-in.",
      petsAllowed: true, smokingAllowed: false,
    },
    {
      name:        "Himalayan Retreat Manali",
      description: "Nestled in the snow-capped Himalayas, this boutique retreat offers breathtaking mountain views, cozy fireplaces, and access to pristine hiking trails.",
      city: "Manali", state: "Himachal Pradesh", country: "India",
      address:     "Old Manali Road, Manali 175131",
      starRating:  4, status: "approved", avgRating: 4.5, reviewCount: 167,
      images:      ["https://images.unsplash.com/photo-1601918774946-25832a4be0d6?w=800"],
      amenities:   ["wifi","restaurant","parking","ac","gym"],
      tags:        ["mountain","adventure","honeymoon","trekking"],
      checkInTime: "14:00", checkOutTime: "11:00",
      cancellation:"Free cancellation up to 48 hours before check-in.",
      petsAllowed: true, smokingAllowed: false,
    },
    {
      name:        "The Oberoi New Delhi",
      description: "An iconic landmark in New Delhi, offering exceptional luxury, exquisite dining, and impeccable service at the heart of the capital.",
      city: "Delhi", state: "Delhi", country: "India",
      address:     "Dr. Zakir Hussain Marg, New Delhi 110003",
      starRating:  5, status: "approved", avgRating: 4.9, reviewCount: 523,
      images:      ["https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800"],
      amenities:   ["wifi","pool","gym","spa","restaurant","bar","room_service","parking","ac","business_center","airport_shuttle"],
      tags:        ["luxury","business","city-center","award-winning"],
      checkInTime: "14:00", checkOutTime: "12:00",
      cancellation:"Free cancellation up to 48 hours before check-in.",
      petsAllowed: false, smokingAllowed: false,
    },
    {
      name:        "Backwater Bliss Alleppey",
      description: "Float through the serene backwaters of Kerala on our exclusive houseboat experience, complemented by Ayurvedic treatments and authentic cuisine.",
      city: "Alleppey", state: "Kerala", country: "India",
      address:     "Alappuzha Beach Road, Alleppey 688012",
      starRating:  4, status: "approved", avgRating: 4.4, reviewCount: 134,
      images:      ["https://images.unsplash.com/photo-1602002418082-a4443e081dd1?w=800"],
      amenities:   ["wifi","restaurant","spa","ac"],
      tags:        ["backwater","houseboat","ayurveda","nature"],
      checkInTime: "12:00", checkOutTime: "10:00",
      cancellation:"Free cancellation up to 24 hours before check-in.",
      petsAllowed: false, smokingAllowed: false,
    },
  ];

  const hotels = await Promise.all(
    hotelsData.map(h => prisma.hotel.create({ data: { ...h, ownerId: ownerUser.id } }))
  );
  console.log(`🏨 Created ${hotels.length} hotels`);

  // ── Rooms ─────────────────────────────────────────────────────────
  const roomTemplates: {
    name: string; type: RoomType; description: string;
    price: number; adults: number; children: number;
    size: number; amenities: string[]; totalRooms: number;
  }[] = [
    {
      name:       "Deluxe Room",
      type:       "deluxe",
      description:"Spacious deluxe room with city view, king-size bed, and premium amenities.",
      price: 8999, adults: 2, children: 1, size: 400,
      amenities:  ["king_bed","tv","minibar","safe","work_desk","coffee_maker"],
      totalRooms: 10,
    },
    {
      name:       "Premium Suite",
      type:       "suite",
      description:"Luxurious suite with separate living area, panoramic views, and butler service.",
      price: 18999, adults: 2, children: 2, size: 800,
      amenities:  ["king_bed","jacuzzi","balcony","tv","minibar","safe","bathtub"],
      totalRooms: 5,
    },
    {
      name:       "Standard Twin",
      type:       "twin",
      description:"Comfortable twin room perfect for friends or colleagues travelling together.",
      price: 5999, adults: 2, children: 0, size: 320,
      amenities:  ["twin_beds","tv","safe","work_desk"],
      totalRooms: 15,
    },
  ];

  let roomCount = 0;
  for (const hotel of hotels) {
    await Promise.all(
      roomTemplates.map(r =>
        prisma.room.create({ data: { ...r, hotelId: hotel.id } })
      )
    );
    roomCount += roomTemplates.length;
  }
  console.log(`🛏️  Created ${roomCount} rooms`);

  console.log("\n✅ Seed complete!");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`Admin:    admin@stayhub.com / Admin@123`);
  console.log(`Owner:    owner@stayhub.com / Owner@123`);
  console.log(`Customer: user@stayhub.com  / User@123`);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
}

seed()
  .catch(err => { console.error("❌ Seed failed:", err); process.exit(1); })
  .finally(() => prisma.$disconnect());
