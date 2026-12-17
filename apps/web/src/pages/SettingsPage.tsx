import React, { useState, useEffect } from 'react';
import { Page, PageHeader } from '@/components/ui/page.js';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth.js';
import { useCompany } from '@/context/useCompany.js';
import { useTheme } from '@/context/useTheme.js';
import {
  getWorkspaceSettings,
  updateWorkspaceSettings,
  type NotificationPreferences,
  type WorkspaceSettings,
} from '@/api/settings.js';
import {
  listTeamMembers,
  inviteTeamMember,
  reissueInviteLink,
  type InviteLink,
  type TeamMember,
} from '@/api/teams.js';
import {
  getSubscription,
  getUsageSummary,
  changePlan,
  getPlans,
  type SubscriptionView,
  type UsageSummary,
  type PlanDefinition,
  type PlanTier,
} from '@/api/billing.js';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs.js';
import { Button } from '@/components/ui/button.js';
import {
  Building2,
  Bell,
  Shield,
  Users,
  Settings,
  CreditCard,
  CheckCircle2,
  Sun,
  Moon,
} from 'lucide-react';
import { GeneralSettingsTab } from '@/components/settings/GeneralSettingsTab.js';
import { BillingSettingsTab } from '@/components/settings/BillingSettingsTab.js';
import { NotificationsSettingsTab } from '@/components/settings/NotificationsSettingsTab.js';
import { SecuritySettingsTab } from '@/components/settings/SecuritySettingsTab.js';
import { TeamSettingsTab } from '@/components/settings/TeamSettingsTab.js';
import { CompaniesSettingsTab } from '@/components/settings/CompaniesSettingsTab.js';

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { companies, selectedCompanyId, setSelectedCompanyId, createCompany } = useCompany();
  const { theme, toggleTheme } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = searchParams.get('tab') || 'general';

  const handleTabChange = (value: string) => {
    setSearchParams({ tab: value });
  };

  // Workspace settings state
  const [workspaceSettings, setWorkspaceSettings] = useState<WorkspaceSettings | null>(null);
  const [notifications, setNotifications] = useState<NotificationPreferences>({
    notifyDeadlines: true,
    notifyEvidenceExpiry: true,
    notifyReviewRequests: true,
    notifyHighRiskFlags: true,
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState(false);

  // Team members state
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [isTeamLoading, setIsTeamLoading] = useState(false);
  const [isInvitingMember, setIsInvitingMember] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState('BID_MANAGER');
  const [isSubmittingInvite, setIsSubmittingInvite] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteLink, setInviteLink] = useState<InviteLink | null>(null);

  // New Company form in Company tab
  const [isAddingCompany, setIsAddingCompany] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newGstin, setNewGstin] = useState('');
  const [isSubmittingCompany, setIsSubmittingCompany] = useState(false);
  const [companyError, setCompanyError] = useState<string | null>(null);

  // Billing & Subscription state
  const [subscription, setSubscription] = useState<SubscriptionView | null>(null);
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [plans, setPlans] = useState<PlanDefinition[]>([]);
  const [isChangingPlan, setIsChangingPlan] = useState(false);
  const [billingFeedback, setBillingFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Load workspace settings on mount
  useEffect(() => {
    const fetchSettings = async () => {
      const res = await getWorkspaceSettings();
      if (res.ok) {
        setWorkspaceSettings(res.data);
        if (res.data.notificationPreferences) {
          setNotifications(res.data.notificationPreferences);
        }
      }
    };
    fetchSettings();
  }, []);

  // Load team members when team tab is active
  useEffect(() => {
    if (activeTab === 'team') {
      const fetchTeam = async () => {
        setIsTeamLoading(true);
        const res = await listTeamMembers();
        if (res.ok) {
          setTeamMembers(res.data);
        }
        setIsTeamLoading(false);
      };
      fetchTeam();
    }
  }, [activeTab]);

  // Load billing & usage when billing tab is active
  useEffect(() => {
    if (activeTab === 'billing') {
      const fetchBillingData = async () => {
        const [subRes, usageRes, plansRes] = await Promise.all([
          getSubscription(),
          getUsageSummary(),
          getPlans(),
        ]);
        if (subRes.ok) setSubscription(subRes.data);
        if (usageRes.ok) setUsage(usageRes.data);
        if (plansRes.ok && plansRes.data) setPlans(plansRes.data);
      };
      fetchBillingData();
    }
  }, [activeTab]);

  const handleToggleNotification = async (key: keyof NotificationPreferences, value: boolean) => {
    const updated = { ...notifications, [key]: value };
    setNotifications(updated);
    setIsSavingSettings(true);

    const res = await updateWorkspaceSettings({
      notificationPreferences: updated,
    });

    setIsSavingSettings(false);
    if (res.ok) {
      setWorkspaceSettings(res.data);
      setSettingsSuccess(true);
      setTimeout(() => setSettingsSuccess(false), 2500);
    }
  };

  const handleSelectDefaultCompany = async (companyId: string) => {
    setSelectedCompanyId(companyId);
    const res = await updateWorkspaceSettings({
      defaultCompanyId: companyId,
    });
    if (res.ok) {
      setWorkspaceSettings(res.data);
      setSettingsSuccess(true);
      setTimeout(() => setSettingsSuccess(false), 2500);
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !inviteName.trim()) {
      setInviteError('Name and valid email are required.');
      return;
    }

    setIsSubmittingInvite(true);
    setInviteError(null);

    const res = await inviteTeamMember({
      email: inviteEmail.trim(),
      name: inviteName.trim(),
      role: inviteRole,
    });

    setIsSubmittingInvite(false);

    if (res.ok) {
      setTeamMembers((prev) => [...prev, res.data]);
      setInviteLink(res.data);
      setInviteEmail('');
      setInviteName('');
      setIsInvitingMember(false);
    } else {
      setInviteError(res.error.message || 'Failed to provision team member.');
    }
  };

  const handleReissueInvite = async (memberId: string) => {
    setInviteError(null);
    const res = await reissueInviteLink(memberId);
    if (res.ok) {
      setInviteLink(res.data);
    } else {
      setInviteError(res.error.message || 'Could not create a new invite link.');
    }
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompanyName.trim()) return;

    setIsSubmittingCompany(true);
    setCompanyError(null);
    try {
      const result = await createCompany({
        legalName: newCompanyName.trim(),
        gstin: newGstin.trim() || undefined,
      });
      if (result.ok) {
        setNewCompanyName('');
        setNewGstin('');
        setIsAddingCompany(false);
      } else {
        setCompanyError(
          result.error.status === 403
            ? 'Only an admin can add companies.'
            : result.error.message || 'The company could not be added.',
        );
      }
    } finally {
      setIsSubmittingCompany(false);
    }
  };

  const handleChangePlan = async (tier: PlanTier) => {
    setIsChangingPlan(true);
    setBillingFeedback(null);

    const res = await changePlan({ planTier: tier });
    setIsChangingPlan(false);

    if (res.ok) {
      setSubscription(res.data);
      const usageRes = await getUsageSummary();
      if (usageRes.ok) setUsage(usageRes.data);

      setBillingFeedback({
        type: 'success',
        message: `Plan successfully changed to ${res.data.planName}. New entitlements are active.`,
      });
      setTimeout(() => setBillingFeedback(null), 4000);
    } else {
      setBillingFeedback({
        type: 'error',
        message: res.error.message || 'Failed to update subscription plan.',
      });
    }
  };

  return (
    <Page width="narrow">
      <PageHeader
        title="Settings"
        description="Workspace, team, companies, billing and notifications."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleTheme}
            className="gap-1.5"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            {theme === 'dark' ? 'Dark' : 'Light'}
          </Button>
        }
      />

      {/* Global Feedback Banner */}
      {settingsSuccess && (
        <div className="p-3 rounded-lg bg-primary/10 border border-primary/30 text-primary flex items-center gap-2 text-xs font-medium">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Workspace settings saved.</span>
        </div>
      )}

      {/* 2. Settings Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        <TabsList className="w-full overflow-x-auto overflow-y-hidden">
          <TabsTrigger value="general" className="gap-1.5 text-xs">
            <Settings className="h-3.5 w-3.5" />
            <span>General</span>
          </TabsTrigger>
          <TabsTrigger value="billing" className="gap-1.5 text-xs">
            <CreditCard className="h-3.5 w-3.5" />
            <span>Billing</span>
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-1.5 text-xs">
            <Bell className="h-3.5 w-3.5" />
            <span>Notifications</span>
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-1.5 text-xs">
            <Shield className="h-3.5 w-3.5" />
            <span>Security</span>
          </TabsTrigger>
          <TabsTrigger value="team" className="gap-1.5 text-xs">
            <Users className="h-3.5 w-3.5" />
            <span>Team</span>
          </TabsTrigger>
          <TabsTrigger value="companies" className="gap-1.5 text-xs">
            <Building2 className="h-3.5 w-3.5" />
            <span>Companies</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-6 mt-0">
          <GeneralSettingsTab
            workspaceSettings={workspaceSettings}
            organizationName={user?.organizationName}
            organizationId={user?.organizationId}
            companies={companies}
            selectedCompanyId={selectedCompanyId}
            onSelectDefaultCompany={handleSelectDefaultCompany}
            theme={theme}
            toggleTheme={toggleTheme}
          />
        </TabsContent>

        <TabsContent value="billing" className="space-y-6 mt-0">
          <BillingSettingsTab
            subscription={subscription}
            usage={usage}
            plans={plans}
            isChangingPlan={isChangingPlan}
            billingFeedback={billingFeedback}
            onChangePlan={handleChangePlan}
          />
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6 mt-0">
          <NotificationsSettingsTab
            notifications={notifications}
            isSavingSettings={isSavingSettings}
            onToggleNotification={handleToggleNotification}
          />
        </TabsContent>

        <TabsContent value="security" className="space-y-6 mt-0">
          <SecuritySettingsTab />
        </TabsContent>

        <TabsContent value="team" className="space-y-6 mt-0">
          <TeamSettingsTab
            inviteLink={inviteLink}
            onDismissInviteLink={() => setInviteLink(null)}
            onReissueInvite={handleReissueInvite}
            organizationName={user?.organizationName}
            teamMembers={teamMembers}
            isTeamLoading={isTeamLoading}
            isInvitingMember={isInvitingMember}
            inviteName={inviteName}
            inviteEmail={inviteEmail}
            inviteRole={inviteRole}
            isSubmittingInvite={isSubmittingInvite}
            inviteError={inviteError}
            onSetIsInvitingMember={setIsInvitingMember}
            onSetInviteName={setInviteName}
            onSetInviteEmail={setInviteEmail}
            onSetInviteRole={setInviteRole}
            onSubmitInvite={handleInviteMember}
          />
        </TabsContent>

        <TabsContent value="companies" className="space-y-6 mt-0">
          <CompaniesSettingsTab
            companies={companies}
            selectedCompanyId={selectedCompanyId}
            onSelectCompanyId={setSelectedCompanyId}
            isAddingCompany={isAddingCompany}
            newCompanyName={newCompanyName}
            newGstin={newGstin}
            isSubmittingCompany={isSubmittingCompany}
            companyError={companyError}
            onSetIsAddingCompany={setIsAddingCompany}
            onSetNewCompanyName={setNewCompanyName}
            onSetNewGstin={setNewGstin}
            onSubmitCompany={handleCreateCompany}
          />
        </TabsContent>
      </Tabs>
    </Page>
  );
};
