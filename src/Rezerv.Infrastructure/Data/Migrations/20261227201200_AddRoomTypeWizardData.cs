using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Rezerv.Infrastructure.Data.Migrations;

[DbContext(typeof(ApplicationDbContext))]
[Migration("20261227201200_AddRoomTypeWizardData")]
public partial class AddRoomTypeWizardData : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(
            name: "MaximumAdults",
            table: "RoomTypes",
            type: "integer",
            nullable: false,
            defaultValue: 0);

        migrationBuilder.AddColumn<int>(
            name: "MaximumChildren",
            table: "RoomTypes",
            type: "integer",
            nullable: false,
            defaultValue: 0);

        migrationBuilder.AddColumn<decimal>(
            name: "RoomSizeSquareMeters",
            table: "RoomTypes",
            type: "numeric(8,2)",
            precision: 8,
            scale: 2,
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.Sql(
            """UPDATE "RoomTypes" SET "MaximumAdults" = "Capacity";""");

        migrationBuilder.CreateTable(
            name: "RoomTypeAmenities",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                RoomTypeId = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(
                    type: "character varying(100)",
                    maxLength: 100,
                    nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_RoomTypeAmenities", x => x.Id);
                table.ForeignKey(
                    name: "FK_RoomTypeAmenities_RoomTypes_RoomTypeId",
                    column: x => x.RoomTypeId,
                    principalTable: "RoomTypes",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "RoomTypeBeds",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                RoomTypeId = table.Column<Guid>(type: "uuid", nullable: false),
                BedType = table.Column<string>(
                    type: "character varying(40)",
                    maxLength: 40,
                    nullable: false),
                Quantity = table.Column<int>(type: "integer", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_RoomTypeBeds", x => x.Id);
                table.ForeignKey(
                    name: "FK_RoomTypeBeds_RoomTypes_RoomTypeId",
                    column: x => x.RoomTypeId,
                    principalTable: "RoomTypes",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "RoomTypeImages",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                RoomTypeId = table.Column<Guid>(type: "uuid", nullable: false),
                ImageUrl = table.Column<string>(
                    type: "character varying(2048)",
                    maxLength: 2048,
                    nullable: false),
                AltText = table.Column<string>(
                    type: "character varying(500)",
                    maxLength: 500,
                    nullable: false),
                DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                IsPrimary = table.Column<bool>(type: "boolean", nullable: false),
                CreatedAt = table.Column<DateTimeOffset>(
                    type: "timestamp with time zone",
                    nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_RoomTypeImages", x => x.Id);
                table.ForeignKey(
                    name: "FK_RoomTypeImages_RoomTypes_RoomTypeId",
                    column: x => x.RoomTypeId,
                    principalTable: "RoomTypes",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_RoomTypeAmenities_RoomTypeId_Name",
            table: "RoomTypeAmenities",
            columns: new[] { "RoomTypeId", "Name" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_RoomTypeBeds_RoomTypeId_BedType",
            table: "RoomTypeBeds",
            columns: new[] { "RoomTypeId", "BedType" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_RoomTypeImages_RoomTypeId",
            table: "RoomTypeImages",
            column: "RoomTypeId",
            unique: true,
            filter: "\"IsPrimary\" = TRUE");

        migrationBuilder.CreateIndex(
            name: "IX_RoomTypeImages_RoomTypeId_DisplayOrder",
            table: "RoomTypeImages",
            columns: new[] { "RoomTypeId", "DisplayOrder" },
            unique: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "RoomTypeAmenities");
        migrationBuilder.DropTable(name: "RoomTypeBeds");
        migrationBuilder.DropTable(name: "RoomTypeImages");

        migrationBuilder.DropColumn(
            name: "MaximumAdults",
            table: "RoomTypes");

        migrationBuilder.DropColumn(
            name: "MaximumChildren",
            table: "RoomTypes");

        migrationBuilder.DropColumn(
            name: "RoomSizeSquareMeters",
            table: "RoomTypes");
    }
}
