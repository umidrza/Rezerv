import { useEffect, useState, type FormEvent } from "react";
import { CreditCard, LockKeyhole } from "lucide-react";
import { Link } from "react-router";
import { useAuth } from "../../auth";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import LoadingState from "../../../shared/components/LoadingState";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";
import { routes } from "../../../shared/routing/routes";
import {
  getUserProfile,
  updatePersonalInformation,
  updateStayPreferences,
} from "../api/profileService";
import type { UserProfile } from "../types/profile";

const countries = [
  "Azerbaijan",
  "Canada",
  "France",
  "Germany",
  "Türkiye",
  "United Kingdom",
  "United States",
];

export default function MyProfilePage() {
  const { updateName } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingError, setLoadingError] = useState("");
  const [personalError, setPersonalError] = useState("");
  const [personalSaved, setPersonalSaved] = useState(false);
  const [savingPersonal, setSavingPersonal] = useState(false);
  const [preferencesError, setPreferencesError] = useState("");
  const [preferencesSaved, setPreferencesSaved] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);

  useEffect(() => {
    let active = true;
    getUserProfile()
      .then((result) => {
        if (active) setProfile(result);
      })
      .catch((error: unknown) => {
        if (active) setLoadingError(getErrorMessage(error, "Unable to load your profile."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function updateProfile<K extends keyof UserProfile>(
    key: K,
    value: UserProfile[K],
  ) {
    setProfile((current) => current ? { ...current, [key]: value } : current);
    setPersonalSaved(false);
    setPreferencesSaved(false);
  }

  async function handleSavePersonalInformation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;

    setSavingPersonal(true);
    setPersonalError("");
    setPersonalSaved(false);
    try {
      const updatedProfile = await updatePersonalInformation({
        firstName: profile.firstName,
        lastName: profile.lastName,
        phoneNumber: profile.phoneNumber ?? "",
        dateOfBirth: profile.dateOfBirth || null,
        countryOrRegion: profile.countryOrRegion ?? "",
      });
      setProfile(updatedProfile);
      updateName(
        [updatedProfile.firstName, updatedProfile.lastName]
          .filter(Boolean)
          .join(" "),
      );
      setPersonalSaved(true);
    } catch (error) {
      setPersonalError(getErrorMessage(error, "Unable to save personal details."));
    } finally {
      setSavingPersonal(false);
    }
  }

  async function handleSavePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;

    setSavingPreferences(true);
    setPreferencesError("");
    setPreferencesSaved(false);
    try {
      const updatedProfile = await updateStayPreferences({
        preferredBedType: profile.preferredBedType ?? "",
        floorPreference: profile.floorPreference ?? "",
        specialRequests: profile.specialRequests ?? "",
      });
      setProfile(updatedProfile);
      setPreferencesSaved(true);
    } catch (error) {
      setPreferencesError(getErrorMessage(error, "Unable to save stay preferences."));
    } finally {
      setSavingPreferences(false);
    }
  }

  if (loading) return <LoadingState message="Loading your profile..." />;
  if (loadingError || !profile) {
    return (
      <div className="mx-auto w-full max-w-[1350px] px-4 py-8 sm:px-6 lg:px-8">
        <ErrorMessage message={loadingError || "Your profile is unavailable."} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1350px] space-y-4">
        <header>
          <h1 className="text-[24px] font-bold tracking-[-0.35px] text-foreground">
            My Profile
          </h1>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Manage your personal details and stay preferences.
          </p>
        </header>

        <section className="flex flex-wrap items-center gap-4 rounded-[12px] border border-border bg-card p-4 sm:p-5">
          <img
            src="/images/login-lobby.png"
            alt=""
            className="h-14 w-14 rounded-full border-2 border-brand-primary object-cover"
          />
          <div className="min-w-0">
            <h2 className="text-[16px] font-bold text-foreground">
              {[profile.firstName, profile.lastName].filter(Boolean).join(" ") || "Rezerv traveler"}
            </h2>
            <p className="mt-1 truncate text-[12px] text-muted-foreground">{profile.email}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {profile.countryOrRegion || "Complete your profile to personalize your stays."}
            </p>
          </div>
        </section>

        <form
          onSubmit={(event) => void handleSavePersonalInformation(event)}
          className="rounded-[12px] border border-border bg-card p-4 sm:p-5"
        >
          <div className="border-b border-border pb-3">
            <h2 className="text-[16px] font-semibold text-foreground">Personal Information</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Manage the contact details associated with your account.
            </p>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <ProfileTextField
              label="First Name"
              value={profile.firstName}
              onChange={(value) => updateProfile("firstName", value)}
              required
              autoComplete="given-name"
            />
            <ProfileTextField
              label="Last Name"
              value={profile.lastName}
              onChange={(value) => updateProfile("lastName", value)}
              required
              autoComplete="family-name"
            />
            <label className="text-[10px] font-semibold text-muted-foreground">
              Email Address
              <input
                type="email"
                value={profile.email}
                readOnly
                aria-describedby="profile-email-help"
                className="field-control mt-1 h-10 cursor-not-allowed text-[11px] opacity-70"
              />
              <span id="profile-email-help" className="sr-only">
                Contact support to change your email address.
              </span>
            </label>
            <ProfileTextField
              label="Phone Number"
              type="tel"
              value={profile.phoneNumber ?? ""}
              onChange={(value) => updateProfile("phoneNumber", value)}
              autoComplete="tel"
            />
            <ProfileTextField
              label="Date of Birth"
              type="date"
              value={profile.dateOfBirth ?? ""}
              onChange={(value) => updateProfile("dateOfBirth", value || null)}
            />
            <label className="text-[10px] font-semibold text-muted-foreground">
              Country / Region
              <select
                value={profile.countryOrRegion ?? ""}
                onChange={(event) => updateProfile("countryOrRegion", event.target.value)}
                className="field-control mt-1 h-10 text-[11px]"
              >
                <option value="">Select a country</option>
                {profile.countryOrRegion && !countries.includes(profile.countryOrRegion) && (
                  <option value={profile.countryOrRegion}>{profile.countryOrRegion}</option>
                )}
                {countries.map((country) => <option key={country}>{country}</option>)}
              </select>
            </label>
          </div>

          {personalError && (
            <ErrorMessage
              message={personalError}
              className="mt-3 rounded-lg bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-600 dark:text-red-300"
            />
          )}
          {personalSaved && (
            <p role="status" className="mt-3 text-[11px] font-medium text-green-700 dark:text-green-200">
              Personal details saved.
            </p>
          )}
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={savingPersonal}
              className="h-9 rounded-[8px] bg-brand-primary dark:text-brand-primary-foreground px-4 text-[11px] font-semibold text-white hover:bg-brand-primary-dark disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {savingPersonal ? "Saving..." : "Save Personal Details"}
            </button>
          </div>
        </form>

        <div className="grid gap-4 lg:grid-cols-2">
          <form
            onSubmit={(event) => void handleSavePreferences(event)}
            className="flex flex-col rounded-[12px] border border-border bg-card p-4 sm:p-5"
          >
            <div className="border-b border-border pb-3">
              <h2 className="text-[16px] font-semibold text-foreground">Stay Preferences</h2>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Save your default bed, floor, and room requests.
              </p>
            </div>
            <label className="mt-4 text-[10px] font-semibold text-muted-foreground">
              Preferred Bed Type
              <select
                value={profile.preferredBedType ?? ""}
                onChange={(event) => updateProfile("preferredBedType", event.target.value)}
                className="field-control mt-1 h-10 text-[11px]"
              >
                <option value="">No preference</option>
                {["Single Bed", "Double Bed", "Queen Bed", "King Bed", "Twin Beds"].map((bedType) => (
                  <option key={bedType}>{bedType}</option>
                ))}
              </select>
            </label>
            <label className="mt-3 text-[10px] font-semibold text-muted-foreground">
              Floor & Quietness
              <select
                value={profile.floorPreference ?? ""}
                onChange={(event) => updateProfile("floorPreference", event.target.value)}
                className="field-control mt-1 h-10 text-[11px]"
              >
                <option value="">No preference</option>
                <option>High floor, away from elevator</option>
                <option>High floor</option>
                <option>Quiet room</option>
                <option>Low floor</option>
              </select>
            </label>
            <label className="mt-3 text-[10px] font-semibold text-muted-foreground">
              Default Special Request
              <textarea
                value={profile.specialRequests ?? ""}
                onChange={(event) => updateProfile("specialRequests", event.target.value)}
                maxLength={500}
                rows={3}
                className="field-control mt-1 resize-y py-2 text-[11px]"
              />
            </label>
            {preferencesError && (
              <ErrorMessage
                message={preferencesError}
                className="mt-3 rounded-lg bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-600 dark:text-red-300"
              />
            )}
            {preferencesSaved && (
              <p role="status" className="mt-3 text-[11px] font-medium text-green-700 dark:text-green-200">
                Stay preferences saved.
              </p>
            )}
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={savingPreferences}
                className="h-9 rounded-[8px] bg-brand-primary dark:text-brand-primary-foreground px-4 text-[11px] font-semibold text-white hover:bg-brand-primary-dark disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {savingPreferences ? "Saving..." : "Save Preferences"}
              </button>
            </div>
          </form>

          <section className="flex flex-col rounded-[12px] border border-border bg-card p-4 sm:p-5">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div>
                <h2 className="text-[16px] font-semibold text-foreground">Payment Methods</h2>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Payment details are entered securely at checkout.
                </p>
              </div>
              <LockKeyhole size={15} className="mt-1 text-green-700 dark:text-green-300" aria-label="Secure checkout" />
            </div>
            <div className="my-auto flex items-center gap-3 py-6 text-[12px] text-muted-foreground">
              <CreditCard size={18} className="shrink-0 text-muted-foreground" aria-hidden="true" />
              <p>Saved cards are not stored in your Rezerv profile. Add a payment method securely when booking.</p>
            </div>
            <Link
              to={routes.hotels}
              className="flex h-9 items-center justify-center rounded-[8px] border border-border text-[11px] font-semibold text-muted-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Find a hotel to book
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}

function ProfileTextField({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "tel" | "date";
  required?: boolean;
  autoComplete?: string;
}) {
  return (
    <label className="text-[10px] font-semibold text-muted-foreground">
      {label}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        autoComplete={autoComplete}
        max={type === "date" ? new Date().toISOString().slice(0, 10) : undefined}
        className="field-control mt-1 h-10 text-[11px]"
      />
    </label>
  );
}
