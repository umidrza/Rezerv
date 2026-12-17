using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Rezerv.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class BackendQueryIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Rooms_RoomTypeId",
                table: "Rooms");

            migrationBuilder.DropIndex(
                name: "IX_Bookings_RoomId",
                table: "Bookings");

            migrationBuilder.CreateIndex(
                name: "IX_Rooms_RoomTypeId_IsActive",
                table: "Rooms",
                columns: new[] { "RoomTypeId", "IsActive" });

            migrationBuilder.CreateIndex(
                name: "IX_Hotels_IsActive",
                table: "Hotels",
                column: "IsActive");

            migrationBuilder.CreateIndex(
                name: "IX_Hotels_IsActive_City",
                table: "Hotels",
                columns: new[] { "IsActive", "City" });

            migrationBuilder.CreateIndex(
                name: "IX_Hotels_IsActive_Country",
                table: "Hotels",
                columns: new[] { "IsActive", "Country" });

            migrationBuilder.CreateIndex(
                name: "IX_Hotels_IsActive_Name",
                table: "Hotels",
                columns: new[] { "IsActive", "Name" });

            migrationBuilder.CreateIndex(
                name: "IX_Hotels_IsActive_StarRating",
                table: "Hotels",
                columns: new[] { "IsActive", "StarRating" });

            migrationBuilder.CreateIndex(
                name: "IX_Bookings_RoomId_Status_CheckIn_CheckOut",
                table: "Bookings",
                columns: new[] { "RoomId", "Status", "CheckIn", "CheckOut" });

            migrationBuilder.CreateIndex(
                name: "IX_Bookings_UserId",
                table: "Bookings",
                column: "UserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Rooms_RoomTypeId_IsActive",
                table: "Rooms");

            migrationBuilder.DropIndex(
                name: "IX_Hotels_IsActive",
                table: "Hotels");

            migrationBuilder.DropIndex(
                name: "IX_Hotels_IsActive_City",
                table: "Hotels");

            migrationBuilder.DropIndex(
                name: "IX_Hotels_IsActive_Country",
                table: "Hotels");

            migrationBuilder.DropIndex(
                name: "IX_Hotels_IsActive_Name",
                table: "Hotels");

            migrationBuilder.DropIndex(
                name: "IX_Hotels_IsActive_StarRating",
                table: "Hotels");

            migrationBuilder.DropIndex(
                name: "IX_Bookings_RoomId_Status_CheckIn_CheckOut",
                table: "Bookings");

            migrationBuilder.DropIndex(
                name: "IX_Bookings_UserId",
                table: "Bookings");

            migrationBuilder.CreateIndex(
                name: "IX_Rooms_RoomTypeId",
                table: "Rooms",
                column: "RoomTypeId");

            migrationBuilder.CreateIndex(
                name: "IX_Bookings_RoomId",
                table: "Bookings",
                column: "RoomId");
        }
    }
}
