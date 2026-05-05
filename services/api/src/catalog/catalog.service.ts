import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ProductStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { slugify } from './slug';

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  listCategories() {
    return this.prisma.category.findMany({
      where: { deleted: false },
      orderBy: { name: 'asc' },
    });
  }

  async createCategory(name: string, slug?: string) {
    const s = slug ? slugify(slug) : slugify(name);
    if (!s) throw new BadRequestException('Invalid slug');
    return this.prisma.category.create({ data: { name, slug: s } });
  }

  async updateCategory(id: string, data: { name?: string; slug?: string }) {
    const existing = await this.prisma.category.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Category not found');
    const slug = data.slug
      ? slugify(data.slug)
      : data.name
        ? slugify(data.name)
        : undefined;
    return this.prisma.category.update({
      where: { id },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(slug ? { slug } : {}),
      },
    });
  }

  async deleteCategory(id: string) {
    return this.prisma.category.update({
      where: { id },
      data: { deleted: true },
    });
  }

  listBrands() {
    return this.prisma.brand.findMany({
      where: { deleted: false },
      orderBy: { name: 'asc' },
    });
  }

  async createBrand(name: string, slug?: string) {
    const s = slug ? slugify(slug) : slugify(name);
    if (!s) throw new BadRequestException('Invalid slug');
    return this.prisma.brand.create({ data: { name, slug: s } });
  }

  async updateBrand(id: string, data: { name?: string; slug?: string }) {
    const existing = await this.prisma.brand.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Brand not found');
    const slug = data.slug
      ? slugify(data.slug)
      : data.name
        ? slugify(data.name)
        : undefined;
    return this.prisma.brand.update({
      where: { id },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(slug ? { slug } : {}),
      },
    });
  }

  async deleteBrand(id: string) {
    return this.prisma.brand.update({ where: { id }, data: { deleted: true } });
  }

  async listProducts(params: {
    q?: string;
    categorySlug?: string;
    brandSlug?: string;
    take?: number;
    skip?: number;
    sort?: 'price_asc' | 'price_desc' | 'newest';
  }) {
    const take = Math.min(Math.max(params.take ?? 20, 1), 100);
    const skip = Math.max(params.skip ?? 0, 0);

    const where: Prisma.ProductWhereInput = {
      deleted: false,
      status: ProductStatus.ACTIVE,
    };
    if (params.q) {
      where.OR = [
        { name: { contains: params.q, mode: 'insensitive' } },
        { slug: { contains: params.q, mode: 'insensitive' } },
      ];
    }
    if (params.categorySlug) {
      where.category = { is: { slug: params.categorySlug } };
    }
    if (params.brandSlug) {
      where.brand = { is: { slug: params.brandSlug } };
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include: {
          brand: true,
          category: true,
          images: { where: { deleted: false }, orderBy: { sortOrder: 'asc' } },
          variants: { where: { deleted: false }, orderBy: { price: 'asc' } },
        },
        take,
        skip,
        orderBy: [{ createdAt: 'desc' }],
      }),
      this.prisma.product.count({ where }),
    ]);

    const sorted =
      params.sort === 'price_asc'
        ? [...items].sort(
            (a, b) =>
              (a.variants?.[0]?.price ?? Number.MAX_SAFE_INTEGER) -
              (b.variants?.[0]?.price ?? Number.MAX_SAFE_INTEGER),
          )
        : params.sort === 'price_desc'
          ? [...items].sort(
              (a, b) =>
                (b.variants?.[0]?.price ?? -1) - (a.variants?.[0]?.price ?? -1),
            )
          : items;

    return { items: sorted, total, take, skip };
  }

  async getProductBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: {
        brand: true,
        category: true,
        images: { where: { deleted: false }, orderBy: { sortOrder: 'asc' } },
        variants: { where: { deleted: false }, orderBy: { price: 'asc' } },
      },
    });
    if (!product || product.deleted)
      throw new NotFoundException(`Product not found: ${slug}`);
    return product;
  }

  async listAdminProducts(params: { take?: number; skip?: number }) {
    const take = Math.min(Math.max(params.take ?? 50, 1), 200);
    const skip = Math.max(params.skip ?? 0, 0);

    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where: { deleted: false },
        include: {
          brand: true,
          category: true,
          images: { where: { deleted: false }, orderBy: { sortOrder: 'asc' } },
          variants: {
            where: { deleted: false },
            orderBy: { createdAt: 'asc' },
          },
        },
        orderBy: [{ updatedAt: 'desc' }],
        take,
        skip,
      }),
      this.prisma.product.count({ where: { deleted: false } }),
    ]);

    return { items, total, take, skip };
  }

  async createProduct(data: {
    name: string;
    slug?: string;
    description?: string;
    categoryId: string;
    brandId: string;
    variants?: Array<{
      sku: string;
      attributes: Record<string, unknown>;
      price: number;
      promoPrice?: number;
      stockQty?: number;
    }>;
    images?: Array<{ url: string; sortOrder?: number }>;
  }) {
    const slug = data.slug ? slugify(data.slug) : slugify(data.name);
    if (!slug) throw new BadRequestException('Invalid slug');

    return this.prisma.product.create({
      data: {
        name: data.name,
        slug,
        description: data.description ?? '',
        categoryId: data.categoryId,
        brandId: data.brandId,
        variants: data.variants?.length
          ? {
              create: data.variants.map((v) => ({
                sku: v.sku,
                attributes: (v.attributes ?? {}) as Prisma.InputJsonValue,
                price: v.price,
                promoPrice: v.promoPrice,
                stockQty: v.stockQty ?? 0,
              })),
            }
          : undefined,
        images: data.images?.length
          ? {
              create: data.images.map((img) => ({
                url: img.url,
                sortOrder: img.sortOrder ?? 0,
              })),
            }
          : undefined,
      },
      include: {
        brand: true,
        category: true,
        images: { where: { deleted: false }, orderBy: { sortOrder: 'asc' } },
        variants: { where: { deleted: false }, orderBy: { price: 'asc' } },
      },
    });
  }

  async updateProduct(
    id: string,
    data: {
      name?: string;
      slug?: string;
      description?: string;
      categoryId?: string;
      brandId?: string;
      status?: ProductStatus;
    },
  ) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing || existing.deleted)
      throw new NotFoundException('Product not found');

    const slug = data.slug
      ? slugify(data.slug)
      : data.name
        ? slugify(data.name)
        : undefined;

    return this.prisma.product.update({
      where: { id },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(slug ? { slug } : {}),
        ...(data.description != null ? { description: data.description } : {}),
        ...(data.categoryId ? { categoryId: data.categoryId } : {}),
        ...(data.brandId ? { brandId: data.brandId } : {}),
        ...(data.status ? { status: data.status } : {}),
      },
      include: {
        brand: true,
        category: true,
        images: { where: { deleted: false }, orderBy: { sortOrder: 'asc' } },
        variants: { where: { deleted: false }, orderBy: { price: 'asc' } },
      },
    });
  }

  async deleteProduct(id: string) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing || existing.deleted)
      throw new NotFoundException('Product not found');
    return this.prisma.product.update({
      where: { id },
      data: { deleted: true },
    });
  }

  async addVariant(
    productId: string,
    data: {
      sku: string;
      attributes: Record<string, unknown>;
      price: number;
      promoPrice?: number;
      stockQty?: number;
    },
  ) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product || product.deleted)
      throw new NotFoundException('Product not found');

    return this.prisma.productVariant.create({
      data: {
        productId,
        sku: data.sku,
        attributes: (data.attributes ?? {}) as Prisma.InputJsonValue,
        price: data.price,
        promoPrice: data.promoPrice,
        stockQty: data.stockQty ?? 0,
      },
    });
  }

  async updateVariant(
    id: string,
    data: {
      attributes?: Record<string, unknown>;
      price?: number;
      promoPrice?: number | null;
      stockQty?: number;
    },
  ) {
    const existing = await this.prisma.productVariant.findUnique({
      where: { id },
    });
    if (!existing || existing.deleted)
      throw new NotFoundException('Variant not found');

    return this.prisma.productVariant.update({
      where: { id },
      data: {
        ...(data.attributes
          ? { attributes: data.attributes as Prisma.InputJsonValue }
          : {}),
        ...(data.price != null ? { price: data.price } : {}),
        ...(data.promoPrice !== undefined
          ? { promoPrice: data.promoPrice }
          : {}),
        ...(data.stockQty != null ? { stockQty: data.stockQty } : {}),
      },
    });
  }

  async deleteVariant(id: string) {
    const existing = await this.prisma.productVariant.findUnique({
      where: { id },
    });
    if (!existing || existing.deleted)
      throw new NotFoundException('Variant not found');
    return this.prisma.productVariant.update({
      where: { id },
      data: { deleted: true },
    });
  }

  async addImage(productId: string, data: { url: string; sortOrder?: number }) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product || product.deleted)
      throw new NotFoundException('Product not found');
    return this.prisma.productImage.create({
      data: {
        productId,
        url: data.url,
        sortOrder: data.sortOrder ?? 0,
      },
    });
  }

  async deleteImage(id: string) {
    const existing = await this.prisma.productImage.findUnique({
      where: { id },
    });
    if (!existing || existing.deleted)
      throw new NotFoundException('Image not found');
    return this.prisma.productImage.update({
      where: { id },
      data: { deleted: true },
    });
  }
}
