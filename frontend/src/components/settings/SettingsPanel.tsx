"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import FormField from "@/components/ui/FormField";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { ApiError, api } from "@/lib/api";
import { isValidEmail } from "@/lib/validators";
import { DURATION_OPTIONS, loadPreferences, savePreferences } from "@/lib/preferences";
import styles from "./SettingsPanel.module.css";


const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // keep in sync with the backend

export default function SettingsPanel() {
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [emailError, setEmailError] = useState<string>();
  const [name, setName] = useState("");
  const [savedName, setSavedName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string>();
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [duration, setDuration] = useState("30");

  useEffect(() => {
    let active = true;
    api
      .getCurrentUser()
      .then((u) => {
        if (!active) return;
        setName(u.full_name);
        setSavedName(u.full_name);
        setEmail(u.email);
        setEmailInput(u.email);
        setAvatarUrl(u.avatar_url);
        setDuration(String(loadPreferences().defaultDuration));
      })
      .catch((err: Error) => {
        if (active) setLoadError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  function notifyNavbar() {
    window.dispatchEvent(new Event("meetnow:user-updated"));
  }

    async function handleProfileSave(e: FormEvent) {
    e.preventDefault();

    let invalid = false;
    if (!name.trim()) {
      setNameError("Name is required");
      invalid = true;
    } else {
      setNameError(undefined);
    }
    if (!emailInput.trim()) {
      setEmailError("Email is required");
      invalid = true;
    } else if (!isValidEmail(emailInput)) {
      setEmailError("Enter a valid email address");
      invalid = true;
    } else {
      setEmailError(undefined);
    }
    if (invalid) return;

    setSaving(true);
    try {
      const user = await api.updateCurrentUser(name.trim(), emailInput.trim());
      setName(user.full_name);
      setSavedName(user.full_name);
      setEmail(user.email);
      setEmailInput(user.email);
      notifyNavbar();
      toast.success("Profile updated");
    } catch (err) {
      // e.g. "This email is already in use." shows under the field
      const message = err instanceof Error ? err.message : "Could not update profile.";
      if (err instanceof ApiError && err.code === "EMAIL_TAKEN") setEmailError(message);
      else toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoChosen(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the user pick the same file again later
    if (!file) return;

    // Quick checks for instant feedback; the backend checks again
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Please choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error("Image must be 2 MB or smaller.");
      return;
    }

    setPhotoBusy(true);
    try {
      const user = await api.uploadAvatar(file);
      setAvatarUrl(user.avatar_url);
      notifyNavbar();
      toast.success("Profile photo updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload the photo.");
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handlePhotoRemove() {
    setPhotoBusy(true);
    try {
      const user = await api.removeAvatar();
      setAvatarUrl(user.avatar_url);
      notifyNavbar();
      toast.success("Profile photo removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove the photo.");
    } finally {
      setPhotoBusy(false);
    }
  }

  function handlePreferencesSave(e: FormEvent) {
    e.preventDefault();
    const ok = savePreferences({ defaultDuration: Number(duration) });
    if (ok) toast.success("Preferences saved");
    else toast.error("Could not save preferences in this browser.");
  }

  if (loadError) return <p className={styles.error}>Could not load your profile: {loadError}</p>;
  if (email === null) {
    return (
      <div className={styles.loading}>
        <Spinner size={30} />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Settings</h1>

      <section className={styles.card}>
        <h2>Profile photo</h2>
        <div className={styles.photoRow}>
          <Avatar name={savedName} src={avatarUrl} size={80} />
          <div className={styles.photoInfo}>
            <div className={styles.photoButtons}>
              <Button
                variant="secondary"
                loading={photoBusy}
                onClick={() => fileInput.current?.click()}
              >
                {avatarUrl ? "Change photo" : "Upload photo"}
              </Button>
              {avatarUrl && (
                <Button variant="ghost" disabled={photoBusy} onClick={handlePhotoRemove}>
                  Remove
                </Button>
              )}
            </div>
            <p className={styles.hint}>JPG, PNG or WebP. Maximum 2 MB.</p>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoChosen}
            hidden
          />
        </div>
      </section>

      <form className={styles.card} onSubmit={handleProfileSave} noValidate>
        <h2>Profile</h2>
        <FormField label="Full name" htmlFor="profile-name" error={nameError}>
          <input
            id="profile-name"
            className="control"
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!nameError}
          />
        </FormField>
        <FormField label="Email" htmlFor="profile-email" error={emailError}>
          <input
            id="profile-email"
            type="email"
            className="control"
            value={emailInput}
            maxLength={255}
            onChange={(e) => setEmailInput(e.target.value)}
            aria-invalid={!!emailError}
          />
        </FormField>
        <div className={styles.actions}>
          <Button type="submit" loading={saving}>
            Save profile
          </Button>
        </div>
      </form>

      <form className={styles.card} onSubmit={handlePreferencesSave}>
        <h2>Preferences</h2>
        <FormField
          label="Default meeting duration"
          htmlFor="pref-duration"
          hint="Used as the starting value in the Schedule form. Saved in this browser."
        >
          <select
            id="pref-duration"
            className="control"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          >
            {DURATION_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m >= 60 && m % 60 === 0 ? `${m / 60} hour${m > 60 ? "s" : ""}` : `${m} minutes`}
              </option>
            ))}
          </select>
        </FormField>
        <div className={styles.actions}>
          <Button type="submit">Save preferences</Button>
        </div>
      </form>
    </div>
  );
}