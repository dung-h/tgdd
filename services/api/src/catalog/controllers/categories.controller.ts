import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CatalogService } from '../catalog.service';

@ApiTags('catalog')
@Controller()
export class CategoriesController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('categories')
  list() {
    return this.catalog.listCategories();
  }
}
