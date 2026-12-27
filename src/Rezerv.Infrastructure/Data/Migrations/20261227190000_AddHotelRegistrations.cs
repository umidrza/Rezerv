using System;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Rezerv.Infrastructure.Data;

#nullable disable

namespace Rezerv.Infrastructure.Data.Migrations;

[DbContext(typeof(ApplicationDbContext))]
[Migration("20261227190000_AddHotelRegistrations")]
public partial class AddHotelRegistrations : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "HotelRegistrations",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ManagerId = table.Column<Guid>(type: "uuid", nullable: false),
                HotelId = table.Column<Guid>(type: "uuid", nullable: true),
                Status = table.Column<int>(type: "integer", nullable: false),
                DraftDataJson = table.Column<string>(type: "text", nullable: false),
                AdminNotes = table.Column<string>(
                    type: "character varying(2000)",
                    maxLength: 2000,
                    nullable: true),
                CreatedAt = table.Column<DateTimeOffset>(
                    type: "timestamp with time zone",
                    nullable: false),
                UpdatedAt = table.Column<DateTimeOffset>(
                    type: "timestamp with time zone",
                    nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_HotelRegistrations", x => x.Id);
                table.ForeignKey(
                    name: "FK_HotelRegistrations_AspNetUsers_ManagerId",
                    column: x => x.ManagerId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_HotelRegistrations_Hotels_HotelId",
                    column: x => x.HotelId,
                    principalTable: "Hotels",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
            });

        migrationBuilder.CreateIndex(
            name: "IX_HotelRegistrations_HotelId",
            table: "HotelRegistrations",
            column: "HotelId");

        migrationBuilder.CreateIndex(
            name: "IX_HotelRegistrations_ManagerId",
            table: "HotelRegistrations",
            column: "ManagerId");

        migrationBuilder.CreateIndex(
            name: "IX_HotelRegistrations_Status_CreatedAt",
            table: "HotelRegistrations",
            columns: new[] { "Status", "CreatedAt" });
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "HotelRegistrations");
    }
}
