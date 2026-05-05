import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { CatalogService } from '../catalog.service';

@ApiTags('catalog')
@Controller()
export class ProductsController {
  constructor(private readonly catalog: CatalogService) {}

  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'categorySlug', required: false })
  @ApiQuery({ name: 'brandSlug', required: false })
  @ApiQuery({ name: 'take', required: false })
  @ApiQuery({ name: 'skip', required: false })
  @ApiQuery({
    name: 'sort',
    required: false,
    enum: ['price_asc', 'price_desc', 'newest'],
  })
  @Get('products')
  list(
    @Query('q') q?: string,
    @Query('categorySlug') categorySlug?: string,
    @Query('brandSlug') brandSlug?: string,
    @Query('take') take?: string,
    @Query('skip') skip?: string,
    @Query('sort') sort?: 'price_asc' | 'price_desc' | 'newest',
  ) {
    return this.catalog.listProducts({
      q,
      categorySlug,
      brandSlug,
      take: take ? Number(take) : undefined,
      skip: skip ? Number(skip) : undefined,
      sort,
    });
  }

  @Get('search')
  search(
    @Query('q') q?: string,
    @Query('categorySlug') categorySlug?: string,
    @Query('brandSlug') brandSlug?: string,
    @Query('take') take?: string,
    @Query('skip') skip?: string,
    @Query('sort') sort?: 'price_asc' | 'price_desc' | 'newest',
  ) {
    return this.list(q, categorySlug, brandSlug, take, skip, sort);
  }

  @Get('products/:slug')
  get(@Param('slug') slug: string) {
    return this.catalog.getProductBySlug(slug);
  }
}
