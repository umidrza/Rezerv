using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Rezerv.Infrastructure.Data;

namespace Rezerv.Infrastructure.Data.Migrations;

[DbContext(typeof(ApplicationDbContext))]
[Migration("20261219120000_AddRefundActorAudit")]
public sealed class AddRefundActorAudit : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<Guid>(
            name: "LastRefundActorUserId",
            table: "Bookings",
            type: "uuid",
            nullable: true);
        migrationBuilder.AddColumn<bool>(
            name: "LastRefundWasAdmin",
            table: "Bookings",
            type: "boolean",
            nullable: false,
            defaultValue: false);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(name: "LastRefundActorUserId", table: "Bookings");
        migrationBuilder.DropColumn(name: "LastRefundWasAdmin", table: "Bookings");
    }
}
