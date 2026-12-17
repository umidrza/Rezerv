using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Rezerv.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class BookingAvailabilityExclusionConstraint : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "CREATE EXTENSION IF NOT EXISTS btree_gist;");
            migrationBuilder.Sql(
                """
                ALTER TABLE "Bookings"
                ADD CONSTRAINT "Bookings_no_overlapping_reservations"
                EXCLUDE USING gist (
                    "RoomId" WITH =,
                    tstzrange("CheckIn", "CheckOut", '[)') WITH &&
                )
                WHERE ("Status" IN (1, 2));
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                ALTER TABLE "Bookings"
                DROP CONSTRAINT IF EXISTS "Bookings_no_overlapping_reservations";
                """);
        }
    }
}
