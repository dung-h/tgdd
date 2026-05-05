import { PrismaClient, Role } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

function unsplash(photoId: string, size: { w: number; h: number }) {
  const { w, h } = size;
  // Keep the URL deterministic and cache-friendly.
  return `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&fm=jpg&q=80&w=${w}&h=${h}`;
}

function slugify(input: string) {
  return input
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function fnv1a32(input: string): number {
  // Deterministic (non-crypto) hash for stable demo selections.
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@example.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345';
  const customerEmail =
    process.env.SEED_CUSTOMER_EMAIL ?? 'customer@example.com';
  const customerPassword =
    process.env.SEED_CUSTOMER_PASSWORD ?? 'Customer@12345';

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash: await argon2.hash(adminPassword),
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: customerEmail },
    update: {},
    create: {
      email: customerEmail,
      passwordHash: await argon2.hash(customerPassword),
      role: Role.CUSTOMER,
    },
  });

  const now = new Date();
  const activeFrom = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const activeTo = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);

  await prisma.promotion.upsert({
    where: { code: 'SAVE10' },
    update: {
      type: 'PERCENT',
      rules: { kind: 'PERCENT', percent: 10, minSubtotal: 1_000_000, maxDiscount: 1_000_000 },
      activeFrom,
      activeTo,
      deleted: false,
    },
    create: {
      code: 'SAVE10',
      type: 'PERCENT',
      rules: { kind: 'PERCENT', percent: 10, minSubtotal: 1_000_000, maxDiscount: 1_000_000 },
      activeFrom,
      activeTo,
    },
  });

  await prisma.promotion.upsert({
    where: { code: 'FLAT200K' },
    update: {
      type: 'FIXED',
      rules: { kind: 'FIXED', amount: 200_000, minSubtotal: 3_000_000 },
      activeFrom,
      activeTo,
      deleted: false,
    },
    create: {
      code: 'FLAT200K',
      type: 'FIXED',
      rules: { kind: 'FIXED', amount: 200_000, minSubtotal: 3_000_000 },
      activeFrom,
      activeTo,
    },
  });

  const categoryInputs = [
    { name: 'Smartphones', slug: 'dien-thoai' },
    { name: 'Laptops', slug: 'laptop' },
    { name: 'Tablets', slug: 'tablet' },
    { name: 'Accessories', slug: 'phu-kien' },
    { name: 'Wearables', slug: 'dong-ho' },
  ];

  const brandInputs = [
    { name: 'Apple', slug: 'apple' },
    { name: 'Samsung', slug: 'samsung' },
    { name: 'Xiaomi', slug: 'xiaomi' },
    { name: 'OPPO', slug: 'oppo' },
    { name: 'ASUS', slug: 'asus' },
    { name: 'Dell', slug: 'dell' },
    { name: 'Lenovo', slug: 'lenovo' },
    { name: 'HP', slug: 'hp' },
  ];

  const categories = await Promise.all(
    categoryInputs.map((c) =>
      prisma.category.upsert({
        where: { slug: c.slug },
        update: { name: c.name },
        create: c,
      }),
    ),
  );

  const brands = await Promise.all(
    brandInputs.map((b) =>
      prisma.brand.upsert({
        where: { slug: b.slug },
        update: { name: b.name },
        create: b,
      }),
    ),
  );

  // Always ensure a few named products exist for demos/docs.
  const phones = categories.find((c) => c.slug === 'dien-thoai')!;
  const laptop = categories.find((c) => c.slug === 'laptop')!;
  const apple = brands.find((b) => b.slug === 'apple')!;
  const samsung = brands.find((b) => b.slug === 'samsung')!;

  const demoImages = {
    phone: [
      // iPhone close-up
      unsplash('1736767431540-0d590ba5efc2', { w: 1200, h: 1200 }),
      // iPhone in hand (portrait)
      unsplash('1737948161381-09ce16799886', { w: 900, h: 1200 }),
      // Samsung phone
      unsplash('1621746073870-7fab828925e6', { w: 1200, h: 1200 }),
    ],
    laptop: [
      // MacBook
      unsplash('1520715201072-c02a4aecd012', { w: 1200, h: 900 }),
      // iPad-ish (varied aspect)
      unsplash('1599206896158-17641638f5b5', { w: 1200, h: 900 }),
    ],
    accessory: [
      // Earbuds
      unsplash('1621570070821-2e2b1358fae3', { w: 1200, h: 1200 }),
    ],
    wearable: [
      // Smartwatch
      unsplash('1497565998880-bd009060dcd7', { w: 1200, h: 1200 }),
    ],
  } as const;

  await prisma.product.upsert({
    where: { slug: 'iphone-15' },
    update: {
      name: 'iPhone 15',
      description: 'Seed product',
      images: {
        deleteMany: {},
        create: [
          { url: demoImages.phone[0], sortOrder: 0 },
          { url: demoImages.phone[1], sortOrder: 1 },
        ],
      },
    },
    create: {
      name: 'iPhone 15',
      slug: 'iphone-15',
      description: 'Seed product',
      categoryId: phones.id,
      brandId: apple.id,
      variants: {
        create: [
          {
            sku: 'IP15-128',
            attributes: { color: 'Black', storage: '128GB' },
            price: 22990000,
            stockQty: 50,
          },
          {
            sku: 'IP15-256',
            attributes: { color: 'Blue', storage: '256GB' },
            price: 25990000,
            stockQty: 30,
          },
        ],
      },
      images: {
        create: [
          {
            url: demoImages.phone[0],
            sortOrder: 0,
          },
          {
            url: demoImages.phone[1],
            sortOrder: 1,
          },
        ],
      },
    },
  });

  await prisma.product.upsert({
    where: { slug: 'galaxy-s24' },
    update: {
      name: 'Galaxy S24',
      description: 'Seed product',
      images: {
        deleteMany: {},
        create: [
          { url: demoImages.phone[2], sortOrder: 0 },
          { url: demoImages.phone[0], sortOrder: 1 },
        ],
      },
    },
    create: {
      name: 'Galaxy S24',
      slug: 'galaxy-s24',
      description: 'Seed product',
      categoryId: phones.id,
      brandId: samsung.id,
      variants: {
        create: [
          {
            sku: 'S24-256',
            attributes: { color: 'Gray', storage: '256GB' },
            price: 20990000,
            stockQty: 40,
          },
        ],
      },
      images: {
        create: [
          {
            url: demoImages.phone[2],
            sortOrder: 0,
          },
          {
            url: demoImages.phone[0],
            sortOrder: 1,
          },
        ],
      },
    },
  });

  await prisma.product.upsert({
    where: { slug: 'macbook-air-m3' },
    update: {
      name: 'MacBook Air M3',
      description: 'Seed product',
      images: {
        deleteMany: {},
        create: [
          { url: demoImages.laptop[0], sortOrder: 0 },
          { url: demoImages.laptop[1], sortOrder: 1 },
        ],
      },
    },
    create: {
      name: 'MacBook Air M3',
      slug: 'macbook-air-m3',
      description: 'Seed product',
      categoryId: laptop.id,
      brandId: apple.id,
      variants: {
        create: [
          {
            sku: 'MBA-M3-8-256',
            attributes: { ram: '8GB', storage: '256GB' },
            price: 28990000,
            stockQty: 10,
          },
        ],
      },
      images: {
        create: [
          {
            url: demoImages.laptop[0],
            sortOrder: 0,
          },
          {
            url: demoImages.laptop[1],
            sortOrder: 1,
          },
        ],
      },
    },
  });

  const targetProducts = Number(process.env.SEED_PRODUCTS ?? '120');

  // To avoid long startup times, skip generating a large catalog unless forced.
  const currentCount = await prisma.product.count({ where: { deleted: false } });
  const force = process.env.SEED_FORCE === '1';
  const shouldSeedCatalog = force || currentCount < targetProducts;
  if (!shouldSeedCatalog) {
    console.log('Seed: skipped mock catalog (already enough products)', {
      products: currentCount,
      target: targetProducts,
      tip: 'This run will still repair placeholder images (if any).',
    });
  }

  const modelsByCategorySlug: Record<string, string[]> = {
    'dien-thoai': ['Note', 'A', 'Reno', 'Find', 'Edge', 'Zenfone'],
    laptop: ['Inspiron', 'XPS', 'ThinkPad', 'Pavilion', 'Vivobook', 'MacBook'],
    tablet: ['Tab', 'Pad', 'iPad', 'MatePad'],
    'phu-kien': ['Charger', 'Earbuds', 'Case', 'Cable', 'Powerbank'],
    'dong-ho': ['Watch', 'Band', 'Fit', 'Active'],
  };

  function pickImages(categorySlug: string, idx: number): string[] {
    if (categorySlug === 'dien-thoai') {
      return [
        demoImages.phone[idx % demoImages.phone.length],
        demoImages.phone[(idx + 1) % demoImages.phone.length],
        demoImages.phone[(idx + 2) % demoImages.phone.length],
      ];
    }
    if (categorySlug === 'laptop') {
      return [
        demoImages.laptop[idx % demoImages.laptop.length],
        demoImages.laptop[(idx + 1) % demoImages.laptop.length],
        demoImages.phone[idx % demoImages.phone.length],
      ];
    }
    if (categorySlug === 'tablet') {
      return [
        demoImages.laptop[1],
        demoImages.phone[1],
        demoImages.phone[0],
      ];
    }
    if (categorySlug === 'dong-ho') {
      return [demoImages.wearable[0], demoImages.phone[0], demoImages.phone[2]];
    }
    return [demoImages.accessory[0], demoImages.phone[0], demoImages.phone[1]];
  }

  async function repairPlaceholderImages(): Promise<number> {
    // Older DBs (or older Admin UI) may have seeded placeholder images (picsum).
    // Upgrade them to deterministic Unsplash images so the UI always uses "real" photos.
    const candidates = await prisma.product.findMany({
      where: {
        deleted: false,
        OR: [
          { images: { none: { deleted: false } } },
          {
            images: {
              some: {
                deleted: false,
                url: { contains: 'picsum.photos' },
              },
            },
          },
        ],
      },
      include: { category: true },
    });

    let fixed = 0;
    for (const p of candidates) {
      const idx = fnv1a32(p.slug || p.id);
      const images = pickImages(p.category.slug, idx);
      await prisma.product.update({
        where: { id: p.id },
        data: {
          images: {
            deleteMany: {},
            create: images.map((url, sortOrder) => ({ url, sortOrder })),
          },
        },
      });
      fixed++;
    }

    return fixed;
  }

  let created = 0;
  if (shouldSeedCatalog) {
    for (let i = 1; i <= targetProducts; i++) {
      const category = categories[i % categories.length];
      const brand = brands[i % brands.length];
      const models = modelsByCategorySlug[category.slug] ?? ['Model'];
      const model = models[i % models.length];
      const name = `${brand.name} ${model} Demo ${i}`;
      const slug = `${slugify(name)}-${i}`;

      const exists = await prisma.product.findUnique({ where: { slug } });
      if (exists && !force) continue;

      const basePrice = 500_000 + ((i * 97_000) % 25_000_000);
      const variantCount = category.slug === 'phu-kien' ? 1 : 2;

      const images = pickImages(category.slug, i);
      const data = {
        name,
        slug,
        description: 'Mock catalog item (Sprint 1 seed)',
        categoryId: category.id,
        brandId: brand.id,
        variants: {
          create: Array.from({ length: variantCount }).map((_, j) => ({
            sku: `DEMO-${category.slug.toUpperCase()}-${brand.slug.toUpperCase()}-${i}-V${j + 1}`,
            attributes:
              category.slug === 'dien-thoai'
                ? {
                    storage: j === 0 ? '128GB' : '256GB',
                    color: j === 0 ? 'Black' : 'Blue',
                  }
                : category.slug === 'laptop'
                  ? {
                      ram: j === 0 ? '8GB' : '16GB',
                      storage: j === 0 ? '256GB' : '512GB',
                    }
                  : { option: `V${j + 1}` },
            price: basePrice + j * 300_000,
            promoPrice: j === 1 ? basePrice + j * 250_000 : undefined,
            stockQty: 5 + ((i + j) % 50),
          })),
        },
        images: {
          create: images.map((url, idx) => ({ url, sortOrder: idx })),
        },
      };

      if (exists) {
        await prisma.product.update({
          where: { slug },
          data: {
            name: data.name,
            description: data.description,
            categoryId: data.categoryId,
            brandId: data.brandId,
            images: { deleteMany: {}, create: data.images.create },
          },
        });
      } else {
        await prisma.product.create({ data });
        created++;
      }
    }
  }

  const repaired = await repairPlaceholderImages();
  const finalCount = await prisma.product.count({ where: { deleted: false } });
  console.log('Seed complete:', {
    admin: admin.email,
    created,
    repairedPlaceholderImages: repaired,
    products: finalCount,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
