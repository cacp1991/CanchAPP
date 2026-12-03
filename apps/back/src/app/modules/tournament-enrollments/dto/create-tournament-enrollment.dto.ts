export class CreateTournamentEnrollmentDto {
  tournament_id!: string;
  user_id!: string;
  team_name?: string | null;
}
