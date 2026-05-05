import { Module } from '@nestjs/common';
import { AdminBrandsController } from './controllers/admin-brands.controller';
import { AdminCategoriesController } from './controllers/admin-categories.controller';
import { AdminProductsController } from './controllers/admin-products.controller';
import { BrandsController } from './controllers/brands.controller';
import { CategoriesController } from './controllers/categories.controller';
import { ProductsController } from './controllers/products.controller';
import { CatalogService } from './catalog.service';

@Module({
  controllers: [
    CategoriesController,
    BrandsController,
    ProductsController,
    AdminCategoriesController,
    AdminBrandsController,
    AdminProductsController,
  ],
  providers: [CatalogService],
})
export class CatalogModule {}
