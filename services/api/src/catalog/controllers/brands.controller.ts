import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CatalogService } from '../catalog.service';

@ApiTags('catalog')
@Controller()
export class BrandsController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('brands')
  list() {
    return this.catalog.listBrands();
  }
}
