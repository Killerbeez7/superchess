using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SuperChess.Api.Migrations
{
    /// <summary>
    /// Adds the game setup columns on databases that never received them.
    /// </summary>
    /// <remarks>
    /// PersistSelectedTimeControl and AddUserGameSettings were meant to create these columns, but they
    /// have no [DbContext] attribute, so EF Core never runs them. Databases migrated while
    /// AddMissingPreferredSetupColumns and AddGameRatedAndTimeControlColumns still added the columns
    /// already have them; databases created after those became no-ops do not. Both kinds record the same
    /// migration history, so each column is added only if it is missing. Do not add the attribute to the
    /// two skipped migrations: they would then fail with duplicate columns on existing databases.
    /// </remarks>
    public partial class EnsureGameSetupColumns : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                ALTER TABLE "AspNetUsers"
                    ADD COLUMN IF NOT EXISTS "LastGameMode" character varying(40) NOT NULL DEFAULT 'classical',
                    ADD COLUMN IF NOT EXISTS "LastIncrementSeconds" integer NOT NULL DEFAULT 0,
                    ADD COLUMN IF NOT EXISTS "LastInitialMinutes" integer NOT NULL DEFAULT 5,
                    ADD COLUMN IF NOT EXISTS "LastIsRated" boolean NOT NULL DEFAULT FALSE;
                """);

            migrationBuilder.Sql("""
                ALTER TABLE "Games"
                    ADD COLUMN IF NOT EXISTS "IsRated" boolean NOT NULL DEFAULT FALSE,
                    ADD COLUMN IF NOT EXISTS "TimeControlType" character varying(20) NOT NULL DEFAULT 'Blitz';
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // No-op: the columns may predate this migration, and the previous model already requires them.
        }
    }
}
