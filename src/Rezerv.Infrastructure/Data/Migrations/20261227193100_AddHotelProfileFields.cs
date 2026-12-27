using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Rezerv.Infrastructure.Data;

#nullable disable

namespace Rezerv.Infrastructure.Data.Migrations;

[DbContext(typeof(ApplicationDbContext))]
[Migration("20261227193100_AddHotelProfileFields")]
public partial class AddHotelProfileFields : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "CancellationPolicy",
            table: "Hotels",
            type: "character varying(40)",
            maxLength: 40,
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<string>(
            name: "CheckInTime",
            table: "Hotels",
            type: "character varying(5)",
            maxLength: 5,
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<string>(
            name: "CheckOutTime",
            table: "Hotels",
            type: "character varying(5)",
            maxLength: 5,
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<string>(
            name: "ContactEmail",
            table: "Hotels",
            type: "character varying(254)",
            maxLength: 254,
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<string>(
            name: "ContactPhone",
            table: "Hotels",
            type: "character varying(40)",
            maxLength: 40,
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<string>(
            name: "HotelType",
            table: "Hotels",
            type: "character varying(80)",
            maxLength: 80,
            nullable: false,
            defaultValue: "Hotel");

        migrationBuilder.AddColumn<string>(
            name: "HouseRules",
            table: "Hotels",
            type: "character varying(2000)",
            maxLength: 2000,
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<string>(
            name: "SeoDescription",
            table: "Hotels",
            type: "character varying(500)",
            maxLength: 500,
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<string>(
            name: "SeoTitle",
            table: "Hotels",
            type: "character varying(200)",
            maxLength: 200,
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<DateTimeOffset>(
            name: "UpdatedAt",
            table: "Hotels",
            type: "timestamp with time zone",
            nullable: false,
            defaultValueSql: "CURRENT_TIMESTAMP");

        migrationBuilder.CreateTable(
            name: "HotelFacilities",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                HotelId = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(
                    type: "character varying(100)",
                    maxLength: 100,
                    nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_HotelFacilities", x => x.Id);
                table.ForeignKey(
                    name: "FK_HotelFacilities_Hotels_HotelId",
                    column: x => x.HotelId,
                    principalTable: "Hotels",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.Sql(
            """
            UPDATE "Hotels" AS hotel
            SET "HotelType" = COALESCE(NULLIF(registration."DraftDataJson"::jsonb ->> 'hotelType', ''), hotel."HotelType"),
                "ContactEmail" = COALESCE(registration."DraftDataJson"::jsonb ->> 'contactEmail', ''),
                "ContactPhone" = COALESCE(registration."DraftDataJson"::jsonb ->> 'contactPhone', ''),
                "CheckInTime" = COALESCE(registration."DraftDataJson"::jsonb ->> 'checkInTime', ''),
                "CheckOutTime" = COALESCE(registration."DraftDataJson"::jsonb ->> 'checkOutTime', ''),
                "CancellationPolicy" = COALESCE(registration."DraftDataJson"::jsonb ->> 'cancellationPolicy', ''),
                "HouseRules" = COALESCE(registration."DraftDataJson"::jsonb ->> 'houseRules', ''),
                "SeoTitle" = hotel."Name",
                "SeoDescription" = hotel."Description"
            FROM "HotelRegistrations" AS registration
            WHERE registration."HotelId" = hotel."Id";
            """);

        migrationBuilder.Sql(
            """
            INSERT INTO "HotelFacilities" ("Id", "HotelId", "Name")
            SELECT md5(registration."HotelId"::text || '-' || facility."Name")::uuid,
                   registration."HotelId",
                   facility."Name"
            FROM "HotelRegistrations" AS registration
            CROSS JOIN LATERAL jsonb_array_elements_text(
                COALESCE(registration."DraftDataJson"::jsonb -> 'facilities', '[]'::jsonb)
            ) AS facility("Name")
            WHERE registration."HotelId" IS NOT NULL
            ON CONFLICT DO NOTHING;
            """);

        migrationBuilder.CreateIndex(
            name: "IX_HotelFacilities_HotelId_Name",
            table: "HotelFacilities",
            columns: new[] { "HotelId", "Name" },
            unique: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "HotelFacilities");

        migrationBuilder.DropColumn(name: "CancellationPolicy", table: "Hotels");
        migrationBuilder.DropColumn(name: "CheckInTime", table: "Hotels");
        migrationBuilder.DropColumn(name: "CheckOutTime", table: "Hotels");
        migrationBuilder.DropColumn(name: "ContactEmail", table: "Hotels");
        migrationBuilder.DropColumn(name: "ContactPhone", table: "Hotels");
        migrationBuilder.DropColumn(name: "HotelType", table: "Hotels");
        migrationBuilder.DropColumn(name: "HouseRules", table: "Hotels");
        migrationBuilder.DropColumn(name: "SeoDescription", table: "Hotels");
        migrationBuilder.DropColumn(name: "SeoTitle", table: "Hotels");
        migrationBuilder.DropColumn(name: "UpdatedAt", table: "Hotels");
    }
}
