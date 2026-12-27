import {
  IsEmail,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateCompanyDto {
  @IsString({ message: 'validation.companyName' })
  @MinLength(1, { message: 'validation.companyName' })
  @MaxLength(150, { message: 'validation.companyName' })
  @Matches(/\S/, { message: 'validation.companyName' })
  name!: string;

  @IsOptional()
  @IsEmail({}, { message: 'validation.email' })
  @MaxLength(191, { message: 'validation.email' })
  businessEmail?: string | null;

  @IsOptional()
  @IsString({ message: 'validation.companyDescription' })
  @MaxLength(5000, { message: 'validation.companyDescription' })
  description?: string | null;

  @IsOptional()
  @IsUrl({ require_protocol: true }, { message: 'validation.companyWebsite' })
  @MaxLength(2048, { message: 'validation.companyWebsite' })
  website?: string | null;
}
