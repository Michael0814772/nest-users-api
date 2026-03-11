import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class CreateUserDto {
  // validation will be added later

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsEmail()
  @IsNotEmpty()
  email!: string;
}
