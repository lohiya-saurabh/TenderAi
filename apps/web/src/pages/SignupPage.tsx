import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth.js';
import { type PlanTier } from '@/api/billing.js';
import { Button } from '@/components/ui/button.js';
import { Input } from '@/components/ui/input.js';
import { Label } from '@/components/ui/label.js';
import { AuthLayout } from '@/components/layout/AuthLayout.js';
import { ErrorBanner } from '@/components/common/ErrorBanner.js';
import { Building2, Lock, Mail, User, ArrowRight, Sparkles } from 'lucide-react';
import { enumLabel } from '@/lib/utils.js';

export const SignupPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const selectedPlan = (searchParams.get('plan') as PlanTier) || 'GROWTH';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [gstin, setGstin] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password.trim() || !companyName.trim()) {
      setError('Please fill in your name, email, password, and primary company legal name.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const res = await register({
      name: name.trim(),
      email: email.trim(),
      password,
      organizationName: organizationName.trim() || undefined,
      companyName: companyName.trim(),
      gstin: gstin.trim() || undefined,
      planTier: selectedPlan,
    });

    setIsSubmitting(false);

    if (res.success) {
      navigate('/onboarding', { replace: true });
    } else {
      setError(res.error || 'Failed to create workspace account.');
    }
  };

  return (
    <AuthLayout
      wide
      title="Create your workspace"
      description="Read tenders clause by clause and see what your bid still needs."
    >
      <div className="space-y-6">
        {/* Selected Plan Banner */}
        <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary shrink-0" />
            <div className="text-xs">
              <span className="text-muted-foreground">Selected tier: </span>
              <span className="font-semibold text-foreground">{enumLabel(selectedPlan)}</span>
            </div>
          </div>
          <Link to="/pricing" className="text-2xs text-primary hover:underline">
            Change plan
          </Link>
        </div>

        {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* User Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="fullName" className="text-xs">
                Full name *
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="fullName"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Vikramaditya Rao"
                  className="pl-9 text-xs"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="workEmail" className="text-xs">
                Work email *
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="workEmail"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vikram@sharmaprojects.in"
                  className="pl-9 text-xs"
                  disabled={isSubmitting}
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="passwordVal" className="text-xs">
              Password (min 8 chars) *
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="passwordVal"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="pl-9 text-xs"
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="pt-2 border-t border-border/60">
            <p className="text-2xs font-semibold text-muted-foreground mb-3">
              Workspace &amp; company setup
            </p>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="orgName" className="text-xs">
                  Workspace / organization name (optional)
                </Label>
                <Input
                  id="orgName"
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="e.g. Apex Infrastructure Solutions"
                  className="text-xs"
                  disabled={isSubmitting}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="compName" className="text-xs">
                    Primary company legal name *
                  </Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="compName"
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Apex Infra Pvt Ltd"
                      className="pl-9 text-xs"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="gstinVal" className="text-xs">
                    GSTIN (Optional)
                  </Label>
                  <Input
                    id="gstinVal"
                    type="text"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value)}
                    placeholder="27AAACX1234F1Z5"
                    className="text-xs font-mono"
                    disabled={isSubmitting}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" size="lg" className="w-full gap-2" disabled={isSubmitting}>
              <span>{isSubmitting ? 'Creating workspace…' : 'Create workspace'}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>

        <p className="m-0 border-t border-border pt-6 text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};
