import {
  IsArray,
  IsObject,
  IsString,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class SyncOpDto {
  @IsString()
  @MinLength(8)
  clientOpId!: string;

  @IsString()
  @MinLength(3)
  type!: string;

  @IsObject()
  payload!: Record<string, unknown>;
}

export class SyncPushDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SyncOpDto)
  ops!: SyncOpDto[];
}
