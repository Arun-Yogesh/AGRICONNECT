import { prisma } from "./prisma";
import { hashPassword } from "./auth";
import { calculateProfitSaved, recalculateUserTrustScore } from "./trust";

export async function seedDatabaseIfEmpty() {
  const userCount = await prisma.user.count();
  if (userCount > 0) {
    console.log(`Database already has ${userCount} users. Skipping seed.`);
    return { seeded: false, userCount };
  }

  console.log("Database is empty. Seeding AGRICONNECT demo data...");

  const defaultPassHash = await hashPassword("demo1234");

  const [
    rajeshwar,
    sukhvinder,
    kavita,
    mahesh,
    vikramDealer,
    narmadaDealer,
    kisanBazaarDealer,
    adminUser,
  ] = await Promise.all([
    prisma.user.create({
      data: {
        name: "Rajeshwar Patil",
        email: "farmer.verified@agriconnect.in",
        passwordHash: defaultPassHash,
        role: "FARMER",
        phone: "+91 98230 11450",
        district: "Nashik",
        state: "Maharashtra",
        villageOrCity: "Niphad",
        bio: "3rd-generation onion and grape cultivator using drip irrigation and solar cold storage.",
        verificationStatus: "Verified",
        kisanId: "MH-KIS-849201",
        farmSizeAcres: 14.5,
        primaryCrops: "Red Onion, Grapes, Tomato",
        kycDocRef: "PM-KISAN-MH-849201.pdf",
        kycNotes: "Verified with state land record 7/12 extract & Aadhaar-linked Kisan ID.",
        verifiedAt: new Date("2026-08-15T10:00:00Z"),
      },
    }),
    prisma.user.create({
      data: {
        name: "Sukhvinder Singh",
        email: "farmer.pending@agriconnect.in",
        passwordHash: defaultPassHash,
        role: "FARMER",
        phone: "+91 98140 55219",
        district: "Ludhiana",
        state: "Punjab",
        villageOrCity: "Jagraon",
        bio: "Cultivating export-grade 1121 Basmati paddy and Lokwan wheat with zero stubble burning.",
        verificationStatus: "Pending",
        kisanId: "PB-KIS-330194",
        farmSizeAcres: 9.0,
        primaryCrops: "Basmati Rice, Wheat",
        kycDocRef: "PB-FARMLAND-330194.pdf",
        kycNotes: "Submitted Kisan Credit Card and J-Form harvest receipt for admin verification.",
      },
    }),
    prisma.user.create({
      data: {
        name: "Kavita Devi",
        email: "farmer.unverified@agriconnect.in",
        passwordHash: defaultPassHash,
        role: "FARMER",
        phone: "+91 94310 77812",
        district: "Patna",
        state: "Bihar",
        villageOrCity: "Bihta",
        bio: "Smallholder vegetable and potato grower looking for fair farm-gate buyers.",
        verificationStatus: "Unverified",
        kisanId: "",
        farmSizeAcres: 4.5,
        primaryCrops: "Potato, Cauliflower, Lentils",
      },
    }),
    prisma.user.create({
      data: {
        name: "Mahesh Gowda",
        email: "mahesh.farmer@agriconnect.in",
        passwordHash: defaultPassHash,
        role: "FARMER",
        phone: "+91 99002 44180",
        district: "Mandya",
        state: "Karnataka",
        villageOrCity: "Maddur",
        bio: "Organic spice and pulse producer supplying clean sun-dried turmeric and chana.",
        verificationStatus: "Verified",
        kisanId: "KA-KIS-771204",
        farmSizeAcres: 11.0,
        primaryCrops: "Turmeric, Bengal Gram, Ragi",
        kycDocRef: "KA-FRUITS-ID-771204.pdf",
        kycNotes: "Verified via Karnataka FRUITS farmer registry.",
        verifiedAt: new Date("2026-09-04T09:30:00Z"),
      },
    }),
    prisma.user.create({
      data: {
        name: "Vikram Agro Traders",
        email: "dealer.verified@agriconnect.in",
        passwordHash: defaultPassHash,
        role: "DEALER",
        phone: "+91 98220 90311",
        district: "Pune",
        state: "Maharashtra",
        villageOrCity: "Market Yard, Gultekdi",
        businessName: "Vikram Agro Traders Pvt. Ltd.",
        bio: "Direct farm-gate procurement partner with 48-hour UPI/NEFT settlement and own refrigerated trucks.",
        verificationStatus: "Verified",
        mandiLicense: "APMC-MH-4492",
        gstNumber: "27AABCV4921M1Z5",
        kycDocRef: "APMC-PUNE-4492-LICENSE.pdf",
        kycNotes: "GSTIN and APMC Unified Trading License verified.",
        verifiedAt: new Date("2026-07-22T11:15:00Z"),
      },
    }),
    prisma.user.create({
      data: {
        name: "Narmada Fresh Exports",
        email: "dealer.exports@agriconnect.in",
        passwordHash: defaultPassHash,
        role: "DEALER",
        phone: "+91 98260 67210",
        district: "Indore",
        state: "Madhya Pradesh",
        villageOrCity: "Devi Ahilya Marg",
        businessName: "Narmada Fresh Exports LLP",
        bio: "Bulk buyer of Grade-A grains, oilseeds, and spices for domestic retail and export.",
        verificationStatus: "Verified",
        mandiLicense: "MP-MND-1182",
        gstNumber: "23AABCN8821K1Z2",
        kycDocRef: "MP-MANDI-1182.pdf",
        kycNotes: "IEC & Mandi trader license verified.",
        verifiedAt: new Date("2026-08-01T14:20:00Z"),
      },
    }),
    prisma.user.create({
      data: {
        name: "KisanBazaar Logistics",
        email: "dealer.pending@agriconnect.in",
        passwordHash: defaultPassHash,
        role: "DEALER",
        phone: "+91 97820 33198",
        district: "Jaipur",
        state: "Rajasthan",
        villageOrCity: "Muhana Mandi",
        businessName: "KisanBazaar Agro Logistics",
        bio: "Regional wholesale aggregator expanding direct farm sourcing across Rajasthan and Punjab.",
        verificationStatus: "Pending",
        mandiLicense: "RJ-MND-9012",
        gstNumber: "08AABCK3102L1Z9",
        kycDocRef: "RJ-MUHANA-9012.pdf",
        kycNotes: "Awaiting Admin review of GST certificate and mandi license.",
      },
    }),
    prisma.user.create({
      data: {
        name: "Ananya Sharma",
        email: "admin@agriconnect.in",
        passwordHash: defaultPassHash,
        role: "ADMIN",
        phone: "+91 98110 10001",
        district: "New Delhi",
        state: "Delhi",
        villageOrCity: "Connaught Place",
        bio: "Platform Verification Officer & Marketplace Trust Administrator.",
        verificationStatus: "Verified",
        verifiedAt: new Date("2026-06-01T08:00:00Z"),
      },
    }),
  ]);

  // Crop Lots
  const onionLot = await prisma.cropLot.create({
    data: {
      farmerId: rajeshwar.id,
      cropName: "Red Nashik Onion",
      category: "Vegetables",
      quantity: 45,
      unit: "Quintal",
      grade: "A",
      harvestDate: new Date("2026-11-26T00:00:00Z"),
      mandiBenchmarkPrice: 2100,
      askingPrice: 2350,
      district: "Nashik",
      description:
        "Well-cured rabi-stored Red Nashik onions, uniform 55mm+ bulb size, zero moisture damage, packed in 50kg mesh bags.",
      status: "Available",
    },
  });

  const tomatoLot = await prisma.cropLot.create({
    data: {
      farmerId: rajeshwar.id,
      cropName: "Hybrid Vine Tomato",
      category: "Vegetables",
      quantity: 30,
      unit: "Quintal",
      grade: "B",
      harvestDate: new Date("2026-12-01T00:00:00Z"),
      mandiBenchmarkPrice: 1550,
      askingPrice: 1740,
      district: "Nashik",
      description:
        "Freshly picked firm hybrid tomatoes suitable for regional wholesale and processing, packed in 25kg plastic crates.",
      status: "Available",
    },
  });

  const basmatiLot = await prisma.cropLot.create({
    data: {
      farmerId: sukhvinder.id,
      cropName: "1121 Basmati Paddy",
      category: "Grains",
      quantity: 65,
      unit: "Quintal",
      grade: "A",
      harvestDate: new Date("2026-11-18T00:00:00Z"),
      mandiBenchmarkPrice: 3600,
      askingPrice: 3950,
      district: "Ludhiana",
      description:
        "Extra-long grain 1121 Basmati paddy dried to 13.5% moisture content, lab-tested purity, ready for mill pickup.",
      status: "Available",
    },
  });

  const wheatLot = await prisma.cropLot.create({
    data: {
      farmerId: sukhvinder.id,
      cropName: "Lokwan Sharbati Wheat",
      category: "Grains",
      quantity: 80,
      unit: "Quintal",
      grade: "A",
      harvestDate: new Date("2026-11-10T00:00:00Z"),
      mandiBenchmarkPrice: 2450,
      askingPrice: 2680,
      district: "Ludhiana",
      description:
        "Clean golden-amber wheat, machine cleaned and sorted, zero foreign matter, stored in airtight silos.",
      status: "Available",
    },
  });

  const turmericLot = await prisma.cropLot.create({
    data: {
      farmerId: mahesh.id,
      cropName: "Salem Turmeric Fingers",
      category: "Spices",
      quantity: 25,
      unit: "Quintal",
      grade: "A",
      harvestDate: new Date("2026-11-22T00:00:00Z"),
      mandiBenchmarkPrice: 12800,
      askingPrice: 13900,
      district: "Mandya",
      description:
        "High-curcumin (4.8%) single-polished sun-dried turmeric fingers with rich aroma and vibrant yellow color.",
      status: "Available",
    },
  });

  const chanaLot = await prisma.cropLot.create({
    data: {
      farmerId: mahesh.id,
      cropName: "Desi Bengal Gram (Chana)",
      category: "Pulses",
      quantity: 50,
      unit: "Quintal",
      grade: "A",
      harvestDate: new Date("2026-11-15T00:00:00Z"),
      mandiBenchmarkPrice: 5400,
      askingPrice: 5850,
      district: "Mandya",
      description:
        "Bold-seeded Desi Chana, uniform color, 10% moisture, suitable for dal mills and retail packaging.",
      status: "Reserved",
    },
  });

  const potatoLot = await prisma.cropLot.create({
    data: {
      farmerId: kavita.id,
      cropName: "Kufri Jyoti Potato",
      category: "Vegetables",
      quantity: 40,
      unit: "Quintal",
      grade: "B",
      harvestDate: new Date("2026-11-28T00:00:00Z"),
      mandiBenchmarkPrice: 1300,
      askingPrice: 1460,
      district: "Patna",
      description:
        "Farm-fresh table potatoes washed and graded, ready for direct dispatch from Bihta farm gate.",
      status: "Available",
    },
  });

  // Historical Sold Lots for Completed Deals + Analytics
  const grapesSoldLot = await prisma.cropLot.create({
    data: {
      farmerId: rajeshwar.id,
      cropName: "Thompson Seedless Grapes",
      category: "Fruits",
      quantity: 22,
      unit: "Quintal",
      grade: "A",
      harvestDate: new Date("2026-10-14T00:00:00Z"),
      mandiBenchmarkPrice: 4200,
      askingPrice: 4650,
      district: "Nashik",
      description: "Export-grade green seedless table grapes, 18+ Brix sweetness.",
      status: "Sold",
    },
  });

  const soybeanSoldLot = await prisma.cropLot.create({
    data: {
      farmerId: rajeshwar.id,
      cropName: "Yellow Soybean JS-335",
      category: "Oilseeds",
      quantity: 35,
      unit: "Quintal",
      grade: "A",
      harvestDate: new Date("2026-10-28T00:00:00Z"),
      mandiBenchmarkPrice: 4550,
      askingPrice: 4920,
      district: "Nashik",
      description: "Clean yellow soybean with 19% oil content, moisture below 11%.",
      status: "Sold",
    },
  });

  const ragiSoldLot = await prisma.cropLot.create({
    data: {
      farmerId: mahesh.id,
      cropName: "Organic Finger Millet (Ragi)",
      category: "Grains",
      quantity: 30,
      unit: "Quintal",
      grade: "A",
      harvestDate: new Date("2026-10-20T00:00:00Z"),
      mandiBenchmarkPrice: 3100,
      askingPrice: 3450,
      district: "Mandya",
      description: "Pesticide-free rainfed finger millet cleaned and bagged in 50kg jute sacks.",
      status: "Sold",
    },
  });

  // Offers on Active Lots
  await prisma.offer.create({
    data: {
      lotId: onionLot.id,
      dealerId: vikramDealer.id,
      offerPrice: 2300,
      quantity: 45,
      pickupDate: new Date("2026-12-06T00:00:00Z"),
      notes: "Can send two 10-ton trucks to Niphad farm gate; instant RTGS at weighbridge.",
      status: "Pending",
    },
  });

  await prisma.offer.create({
    data: {
      lotId: onionLot.id,
      dealerId: narmadaDealer.id,
      offerPrice: 2240,
      quantity: 45,
      pickupDate: new Date("2026-12-07T00:00:00Z"),
      notes: "Need mesh-bag grading check on arrival.",
      counterPrice: 2340,
      counterNotes: "Grade-A cured stock, can close at ₹2,340/Quintal if pickup is before Dec 7.",
      status: "Countered",
    },
  });

  await prisma.offer.create({
    data: {
      lotId: turmericLot.id,
      dealerId: narmadaDealer.id,
      offerPrice: 13650,
      quantity: 25,
      pickupDate: new Date("2026-12-08T00:00:00Z"),
      notes: "Interested in full 25 Quintal lot for spice export shipment.",
      status: "Pending",
    },
  });

  await prisma.offer.create({
    data: {
      lotId: basmatiLot.id,
      dealerId: vikramDealer.id,
      offerPrice: 3880,
      quantity: 65,
      pickupDate: new Date("2026-12-09T00:00:00Z"),
      notes: "Moisture meter check on site; immediate UPI/NEFT upon loading.",
      status: "Pending",
    },
  });

  // Active Reserved Deal (Accepted Offer)
  const chanaAcceptedOffer = await prisma.offer.create({
    data: {
      lotId: chanaLot.id,
      dealerId: vikramDealer.id,
      offerPrice: 5800,
      quantity: 50,
      pickupDate: new Date("2026-12-05T00:00:00Z"),
      notes: "Full 50 Quintal pickup with digital weighbridge receipt.",
      status: "Accepted",
    },
  });

  await prisma.deal.create({
    data: {
      lotId: chanaLot.id,
      offerId: chanaAcceptedOffer.id,
      farmerId: mahesh.id,
      dealerId: vikramDealer.id,
      agreedPrice: 5800,
      mandiBenchmarkPrice: chanaLot.mandiBenchmarkPrice,
      quantity: 50,
      unit: chanaLot.unit,
      totalAmount: 5800 * 50,
      profitSaved: calculateProfitSaved(5800, chanaLot.mandiBenchmarkPrice, 50),
      pickupDate: new Date("2026-12-05T00:00:00Z"),
      status: "Picked Up & Paid",
      paymentRef: "NEFT-HDFC-992841",
      notes: "Loaded at Maddur farm gate, 100% payment cleared via NEFT.",
    },
  });

  // Completed Deals + Mutual Reviews
  const grapesOffer = await prisma.offer.create({
    data: {
      lotId: grapesSoldLot.id,
      dealerId: vikramDealer.id,
      offerPrice: 4620,
      quantity: 22,
      pickupDate: new Date("2026-10-16T00:00:00Z"),
      notes: "Reefer van dispatch from Nashik.",
      status: "Accepted",
    },
  });

  const grapesDeal = await prisma.deal.create({
    data: {
      lotId: grapesSoldLot.id,
      offerId: grapesOffer.id,
      farmerId: rajeshwar.id,
      dealerId: vikramDealer.id,
      agreedPrice: 4620,
      mandiBenchmarkPrice: grapesSoldLot.mandiBenchmarkPrice,
      quantity: 22,
      unit: grapesSoldLot.unit,
      totalAmount: 4620 * 22,
      profitSaved: calculateProfitSaved(4620, grapesSoldLot.mandiBenchmarkPrice, 22),
      pickupDate: new Date("2026-10-16T00:00:00Z"),
      status: "Completed",
      paymentRef: "RTGS-ICIC-441029",
      notes: "Completed cleanly with cold-chain transport.",
    },
  });

  const soybeanOffer = await prisma.offer.create({
    data: {
      lotId: soybeanSoldLot.id,
      dealerId: narmadaDealer.id,
      offerPrice: 4890,
      quantity: 35,
      pickupDate: new Date("2026-10-30T00:00:00Z"),
      notes: "Direct mill procurement from Nashik.",
      status: "Accepted",
    },
  });

  const soybeanDeal = await prisma.deal.create({
    data: {
      lotId: soybeanSoldLot.id,
      offerId: soybeanOffer.id,
      farmerId: rajeshwar.id,
      dealerId: narmadaDealer.id,
      agreedPrice: 4890,
      mandiBenchmarkPrice: soybeanSoldLot.mandiBenchmarkPrice,
      quantity: 35,
      unit: soybeanSoldLot.unit,
      totalAmount: 4890 * 35,
      profitSaved: calculateProfitSaved(4890, soybeanSoldLot.mandiBenchmarkPrice, 35),
      pickupDate: new Date("2026-10-30T00:00:00Z"),
      status: "Completed",
      paymentRef: "UPI-AXIS-773120",
      notes: "Oil content verified on site; settled same day.",
    },
  });

  const ragiOffer = await prisma.offer.create({
    data: {
      lotId: ragiSoldLot.id,
      dealerId: vikramDealer.id,
      offerPrice: 3420,
      quantity: 30,
      pickupDate: new Date("2026-10-22T00:00:00Z"),
      notes: "Organic grain purchase.",
      status: "Accepted",
    },
  });

  const ragiDeal = await prisma.deal.create({
    data: {
      lotId: ragiSoldLot.id,
      offerId: ragiOffer.id,
      farmerId: mahesh.id,
      dealerId: vikramDealer.id,
      agreedPrice: 3420,
      mandiBenchmarkPrice: ragiSoldLot.mandiBenchmarkPrice,
      quantity: 30,
      unit: ragiSoldLot.unit,
      totalAmount: 3420 * 30,
      profitSaved: calculateProfitSaved(3420, ragiSoldLot.mandiBenchmarkPrice, 30),
      pickupDate: new Date("2026-10-22T00:00:00Z"),
      status: "Completed",
      paymentRef: "NEFT-SBI-665410",
      notes: "Delivered smoothly.",
    },
  });

  // Mutual Reviews for Completed Deals
  await prisma.review.createMany({
    data: [
      {
        dealId: grapesDeal.id,
        reviewerId: rajeshwar.id,
        revieweeId: vikramDealer.id,
        paymentPromptness: 5,
        onTimePickup: 5,
        qualityAccuracy: 5,
        overallRating: 5.0,
        comment:
          "Vikram Agro sent the reefer truck right on time and cleared RTGS before the truck left the gate.",
      },
      {
        dealId: grapesDeal.id,
        reviewerId: vikramDealer.id,
        revieweeId: rajeshwar.id,
        paymentPromptness: 5,
        onTimePickup: 5,
        qualityAccuracy: 5,
        overallRating: 5.0,
        comment:
          "Top-grade export grapes, exact crate weights and zero bruising. Will buy every harvest!",
      },
      {
        dealId: soybeanDeal.id,
        reviewerId: rajeshwar.id,
        revieweeId: narmadaDealer.id,
        paymentPromptness: 5,
        onTimePickup: 4,
        qualityAccuracy: 5,
        overallRating: 4.7,
        comment:
          "Fair digital weighbridge check and instant same-day payout. Saved over ₹30,000 compared to mandi.",
      },
      {
        dealId: soybeanDeal.id,
        reviewerId: narmadaDealer.id,
        revieweeId: rajeshwar.id,
        paymentPromptness: 5,
        onTimePickup: 5,
        qualityAccuracy: 5,
        overallRating: 5.0,
        comment:
          "Moisture was exactly as listed (10.8%). Very professional and transparent farmer.",
      },
      {
        dealId: ragiDeal.id,
        reviewerId: mahesh.id,
        revieweeId: vikramDealer.id,
        paymentPromptness: 5,
        onTimePickup: 5,
        qualityAccuracy: 4,
        overallRating: 4.7,
        comment: "Smooth pickup and prompt NEFT transfer. Zero middleman deductions.",
      },
      {
        dealId: ragiDeal.id,
        reviewerId: vikramDealer.id,
        revieweeId: mahesh.id,
        paymentPromptness: 5,
        onTimePickup: 5,
        qualityAccuracy: 5,
        overallRating: 5.0,
        comment: "Spotless organic ragi, accurately weighed and ready for loading.",
      },
    ],
  });

  // Recalculate dynamic Trust Scores for all seeded users
  const allUsers = [
    rajeshwar,
    sukhvinder,
    kavita,
    mahesh,
    vikramDealer,
    narmadaDealer,
    kisanBazaarDealer,
    adminUser,
  ];

  for (const u of allUsers) {
    await recalculateUserTrustScore(u.id);
  }

  console.log("AGRICONNECT demo seed complete.");
  return { seeded: true, userCount: allUsers.length };
}
