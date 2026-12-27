using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Rezerv.Infrastructure.Data;

#nullable disable

namespace Rezerv.Infrastructure.Data.Migrations;

[DbContext(typeof(ApplicationDbContext))]
[Migration("20261227141000_AddUserProfilePreferences")]
public sealed class AddUserProfilePreferences : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "CountryOrRegion",
            table: "AspNetUsers",
            type: "character varying(100)",
            maxLength: 100,
            nullable: true);

        migrationBuilder.AddColumn<DateOnly>(
            name: "DateOfBirth",
            table: "AspNetUsers",
            type: "date",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "FloorPreference",
            table: "AspNetUsers",
            type: "character varying(120)",
            maxLength: 120,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "PreferredBedType",
            table: "AspNetUsers",
            type: "character varying(80)",
            maxLength: 80,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "SpecialRequests",
            table: "AspNetUsers",
            type: "character varying(500)",
            maxLength: 500,
            nullable: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(name: "CountryOrRegion", table: "AspNetUsers");
        migrationBuilder.DropColumn(name: "DateOfBirth", table: "AspNetUsers");
        migrationBuilder.DropColumn(name: "FloorPreference", table: "AspNetUsers");
        migrationBuilder.DropColumn(name: "PreferredBedType", table: "AspNetUsers");
        migrationBuilder.DropColumn(name: "SpecialRequests", table: "AspNetUsers");
    }
}
