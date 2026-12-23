import { Loader2Icon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { Button } from "#/components/ui/button";
import { FormSection } from "#/components/ui/form-section";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { Switch } from "#/components/ui/switch";
import { authClient } from "#/lib/auth/auth";

export default function PasswordForm() {
  const [confirmation, setConfirmation] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [error, setError] = useState<string>();
  const [newPassword, setNewPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [revokeOtherSessions, setRevokeOtherSessions] = useState(true);
  const [showPasswords, setShowPasswords] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(undefined);

    if (newPassword.length < 8) {
      setError("Use at least 8 characters for your new password.");
      return;
    }
    if (newPassword !== confirmation) {
      setError("The new passwords do not match.");
      return;
    }

    setPending(true);
    try {
      const result = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions });
      if (result.error) {
        setError(result.error.message ?? "We couldn't change your password.");
        return;
      }

      setConfirmation("");
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password changed.");
    } catch (requestError) {
      console.error("Failed to change the user's password.", requestError);
      setError("We couldn't reach the account service. Try again.");
    } finally {
      setPending(false);
    }
  };

  const type = showPasswords ? "text" : "password";

  return (
    <form onSubmit={submit}>
      <FormSection description={"Change the password you sign in with."} title={"Password"}>
        <div className={"grid gap-2"}>
          <Label htmlFor="current-password">Current Password</Label>
          <Input
            id="current-password"
            type={type}
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className={"grid content-start gap-2"}>
            <Label htmlFor="new-password">New Password</Label>
            <Input
              id="new-password"
              type={type}
              aria-describedby={"new-password-hint"}
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
            />
            <p id="new-password-hint" className={"text-sm text-muted-foreground"}>
              Use at least 8 characters.
            </p>
          </div>
          <div className={"grid content-start gap-2"}>
            <Label htmlFor="confirm-password">Repeat New Password</Label>
            <Input
              id="confirm-password"
              type={type}
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              required
            />
          </div>
        </div>

        <Label className={"min-h-11 gap-3 font-normal"} htmlFor="show-passwords">
          <Switch id="show-passwords" checked={showPasswords} onCheckedChange={setShowPasswords} />
          Show passwords
        </Label>
        <Label className={"min-h-11 gap-3 font-normal"} htmlFor="revoke-sessions">
          <Switch
            id="revoke-sessions"
            checked={revokeOtherSessions}
            onCheckedChange={setRevokeOtherSessions}
            disabled={pending}
          />
          Sign out on every other device
        </Label>

        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        <Button className={"self-start"} disabled={pending} type="submit" variant={"outline"}>
          {pending && <Loader2Icon className="animate-spin motion-reduce:animate-none" />}
          {pending ? "Changing…" : "Change Password"}
        </Button>
      </FormSection>
    </form>
  );
}
