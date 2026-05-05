import { IsIn, IsString } from 'class-validator';

export class CompleteSandboxDto {
  @IsString()
  paymentId!: string;

  @IsIn(['SUCCEEDED', 'FAILED'])
  status!: 'SUCCEEDED' | 'FAILED';
}
