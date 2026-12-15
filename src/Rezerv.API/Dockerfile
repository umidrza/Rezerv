FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY src/Rezerv.Domain/Rezerv.Domain.csproj src/Rezerv.Domain/
COPY src/Rezerv.Application/Rezerv.Application.csproj src/Rezerv.Application/
COPY src/Rezerv.Infrastructure/Rezerv.Infrastructure.csproj src/Rezerv.Infrastructure/
COPY src/Rezerv.API/Rezerv.API.csproj src/Rezerv.API/
RUN dotnet restore src/Rezerv.API/Rezerv.API.csproj
COPY src/ src/
RUN dotnet publish src/Rezerv.API/Rezerv.API.csproj --configuration Release --no-restore --output /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
RUN apt-get update \
    && apt-get install --no-install-recommends -y curl \
    && rm -rf /var/lib/apt/lists/*
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
COPY --from=build /app/publish .
RUN mkdir -p /app/wwwroot/uploads/hotels && chown -R $APP_UID:$APP_UID /app/wwwroot
USER $APP_UID
ENTRYPOINT ["dotnet", "Rezerv.API.dll"]
