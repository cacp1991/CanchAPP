export class CreateDisciplineDto {
  slug!: string;
  name!: string;
  icon!: string;
  image_url!: string;
  display_order?: number;
  is_active?: boolean;
}
