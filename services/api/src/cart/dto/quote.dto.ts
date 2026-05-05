import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

class QuoteItemDto {
  @IsString()
  variantId!: string;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  qty!: number;
}

export class QuoteDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuoteItemDto)
  items!: QuoteItemDto[];

  @IsOptional()
  @IsString()
  @MinLength(3)
  couponCode?: string;
}
