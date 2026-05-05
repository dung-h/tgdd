import {
  Body,
  Controller,
  Delete,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { CatalogService } from '../catalog.service';
import { UpsertBrandDto } from '../dto/upsert-brand.dto';

@ApiTags('admin')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('admin/brands')
export class AdminBrandsController {
  constructor(private readonly catalog: CatalogService) {}

  @Post()
  create(@Body() dto: UpsertBrandDto) {
    return this.catalog.createBrand(dto.name, dto.slug);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpsertBrandDto) {
    return this.catalog.updateBrand(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.catalog.deleteBrand(id);
  }
}
