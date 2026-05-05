import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { CatalogService } from '../catalog.service';
import { AddImageDto } from '../dto/add-image.dto';
import { CreateProductDto } from '../dto/create-product.dto';
import { UpdateProductDto } from '../dto/update-product.dto';
import { CreateVariantDto, UpdateVariantDto } from '../dto/upsert-variant.dto';

@ApiTags('admin')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('admin/products')
export class AdminProductsController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  list(@Query('take') take?: string, @Query('skip') skip?: string) {
    return this.catalog.listAdminProducts({
      take: take ? Number(take) : undefined,
      skip: skip ? Number(skip) : undefined,
    });
  }

  @Post()
  create(@Body() dto: CreateProductDto) {
    return this.catalog.createProduct(dto);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.catalog.updateProduct(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.catalog.deleteProduct(id);
  }

  @Post(':id/variants')
  addVariant(@Param('id') productId: string, @Body() dto: CreateVariantDto) {
    return this.catalog.addVariant(productId, dto);
  }

  @Put('/variants/:variantId')
  updateVariant(
    @Param('variantId') variantId: string,
    @Body() dto: UpdateVariantDto,
  ) {
    return this.catalog.updateVariant(variantId, dto);
  }

  @Delete('/variants/:variantId')
  deleteVariant(@Param('variantId') variantId: string) {
    return this.catalog.deleteVariant(variantId);
  }

  @Post(':id/images')
  addImage(@Param('id') productId: string, @Body() dto: AddImageDto) {
    return this.catalog.addImage(productId, dto);
  }

  @Delete('/images/:imageId')
  deleteImage(@Param('imageId') imageId: string) {
    return this.catalog.deleteImage(imageId);
  }
}
