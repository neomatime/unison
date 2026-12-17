import Link from "next/link";
import { notFound } from "next/navigation";

import { Video } from "lucide-react";

import { CALENDAR_TIMEZONE, canJoin, joinUrlOf } from "@/features/calendar/model";
import { parseAttendees } from "@/features/calendar/attendees";
import { reminderLabel } from "@/features/calendar/reminders";
import { RichText } from "@/features/calendar/components/rich-text";
import { agendaMinutes, formatMinutes, parseAgenda } from "@/features/calendar/description";
import { RoomAccessPanel } from "./room-access";
import { WorkPage } from "@/components/shared/work-page";
import { StatusDot } from "@/components/ui/status-dot";
import { formatCurrency } from "@/lib/utils/format-money";
import { getPhaseFourRecord, type PhaseFourKind } from "../queries/phase-four";

const meta: Record<PhaseFourKind, { category: string; parent: string; base: string; description: string }> = {
  "team-member": { category: "People", parent: "Team", base: "/people/team", description: "Persistent team profile, role and capacity." },
  assignment: { category: "People", parent: "Team Assignments", base: "/people/team/assignments", description: "Persistent project accountability and allocation." },
  onboarding: { category: "Operations", parent: "Onboarding", base: "/operations/onboarding", description: "Persistent client readiness and handover journey." },
  vendor: { category: "Delivery", parent: "Vendors", base: "/delivery/vendors", description: "Persistent vendor ownership, contract and risk profile." },
  task: { category: "Operations", parent: "Tasks", base: "/operations/tasks", description: "Persistent operational task and accountability." },
  "calendar-event": { category: "Operations", parent: "Calendar", base: "/operations/calendar", description: "Persistent operational calendar event." },
};

const fields: Record<PhaseFourKind, Array<[string, string]>> = {
  "team-member": [["Email", "email"], ["Job title", "jobTitle"], ["Delivery role", "deliveryRole"], ["Department", "department"], ["Team", "teamName"], ["Capacity", "capacityPercent"], ["Availability", "availability"], ["Availability note", "availabilityNote"], ["Access role", "accessRole"], ["Joined on", "joinedOn"], ["Status", "status"]],
  assignment: [["Member", "member"], ["Project", "project"], ["Delivery role", "deliveryRole"], ["Allocation", "allocationPercent"], ["Start date", "startDate"], ["End date", "endDate"], ["Status", "status"], ["Notes", "notes"]],
  onboarding: [["Client", "clientName"], ["Owner", "owner"], ["Type", "onboardingType"], ["Stage", "stage"], ["Progress", "progressPercent"], ["Health", "health"], ["Priority", "priority"], ["Start date", "startDate"], ["Target go-live", "targetGoLive"], ["Required documents", "requiredDocuments"], ["Open tasks", "taskCount"], ["Status", "status"], ["Notes", "notes"]],
  vendor: [["Type", "vendorType"], ["Service category", "serviceCategory"], ["Region", "region"], ["Owner", "owner"], ["Primary contact", "primaryContact"], ["Contact email", "contactEmail"], ["Phone", "phone"], ["Contract start", "contractStart"], ["Contract end", "contractEnd"], ["Contract value", "contractValue"], ["Renewal notice", "renewalNoticeDays"], ["SLA", "slaPercent"], ["Data sensitivity", "dataSensitivity"], ["Risk", "riskLevel"], ["Compliance", "complianceStatus"], ["Status", "status"], ["Notes", "notes"]],
  task: [["Description", "description"], ["Assignee", "assignee"], ["Project", "project"], ["Client", "client"], ["Onboarding", "onboarding"], ["Priority", "priority"], ["Due", "dueAt"], ["Completed", "completedAt"], ["Status", "status"]],
  "calendar-event": [["Type", "eventType"], ["Starts", "startAt"], ["Ends", "endAt"], ["All day", "allDay"], ["Location", "location"], ["Teams meeting", "teamsJoinUrl"], ["Reminder", "reminderMinutes"], ["Owner", "owner"], ["Project", "project"], ["Client", "client"], ["Onboarding", "onboarding"], ["Status", "status"]],
};

const statusKeys = new Set(["status", "stage", "health", "riskLevel"]);

export async function PhaseFourDetail({ kind, id, split }: { kind: PhaseFourKind; id: string; split?: boolean }) {
  const record = await getPhaseFourRecord(kind, id);
  if (!record) notFound();
  const info = meta[kind];
  if (split) {
    const shown = fields[kind].filter(([, key]) => formatValue(key, record[key]) !== "—");
    return <WorkPage category={info.category} title={record.name} description={info.description} parent={{ label: info.parent, href: info.base }}>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        {kind === "calendar-event" && canJoin({ teamsJoinUrl: String(record.teamsJoinUrl ?? ""), location: String(record.location ?? ""), status: record.status }) ? <a href={joinUrlOf({ teamsJoinUrl: String(record.teamsJoinUrl ?? ""), location: String(record.location ?? "") }) ?? undefined} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 border border-brand px-4 py-2 text-sm font-semibold text-brand"><Video aria-hidden="true" className="size-4" />Join Teams meeting</a> : null}
        <Link href={`${info.base}/${record.id}/edit`} className="bg-brand px-4 py-2 text-sm font-semibold text-white">Edit record</Link>
      </div>
      <section aria-label="Record details" className="mt-5 border border-border bg-card p-6">
        <h2 className="text-sm font-medium text-foreground">Details</h2>
        <dl className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {shown.map(([label, key]) => <div key={key}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-sm break-words whitespace-pre-wrap text-foreground">{statusKeys.has(key) ? <StatusDot status={formatValue(key, record[key])} /> : formatValue(key, record[key])}</dd></div>)}
        </dl>
      </section>
      {kind === "onboarding" && record.clientId ? <RoomAccessPanel onboardingId={String(record.id)} /> : null}
      {kind === "calendar-event" ? <EventNotes description={String(record.description ?? "")} agenda={parseAgenda(record.agenda)} attendees={parseAttendees(record.attendees)} invited={Boolean(record.teamsEventId)} /> : null}
    </WorkPage>;
  }
  return <WorkPage category={info.category} title={record.name} description={info.description} parent={{ label: info.parent, href: info.base }}>
    <section className="border border-border bg-card">
      <header className="flex items-center justify-between border-b border-border p-6">
        <p className="text-xs tracking-[0.16em] text-brand uppercase">Governed record</p>
        <Link href={`${info.base}/${record.id}/edit`} className="bg-brand px-4 py-2 text-sm font-semibold text-white">Edit record</Link>
      </header>
      <dl className="grid sm:grid-cols-2">
        {fields[kind].map(([label, key]) => <div key={key} className="border-b border-border p-6 sm:odd:border-r"><dt className="text-xs tracking-[0.12em] text-muted-foreground uppercase">{label}</dt><dd className="mt-2 whitespace-pre-wrap text-sm font-semibold">{formatValue(key, record[key])}</dd></div>)}
      </dl>
    </section>
  </WorkPage>;
}

function formatValue(key: string, value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (key === "capacityPercent" || key === "allocationPercent" || key === "progressPercent" || key === "slaPercent") return `${value}%`;
  if (key === "reminderMinutes") return reminderLabel(Number(value));
  if (key === "renewalNoticeDays") return `${value} days`;
  if (key === "contractValue") return formatCurrency(Number(value), "ZAR");
  if (key.endsWith("At")) return new Date(String(value)).toLocaleString("en-ZA", { timeZone: CALENDAR_TIMEZONE });
  if (key.endsWith("Date") || key === "joinedOn" || key === "targetGoLive" || key === "contractStart" || key === "contractEnd") return new Date(`${value}T00:00:00`).toLocaleDateString("en-ZA");
  return String(value);
}

function EventNotes({ description, agenda, attendees, invited }: { description: string; agenda: ReturnType<typeof parseAgenda>; attendees: ReturnType<typeof parseAttendees>; invited: boolean }) {
  if (!description.trim() && !agenda.length && !attendees.length) return null;
  const total = agendaMinutes(agenda);
  return <>
    {description.trim() ? <section aria-label="Description" className="mt-5 border border-border bg-card p-6">
      <h2 className="text-sm font-medium text-foreground">Description</h2>
      <div className="mt-3"><RichText text={description} /></div>
    </section> : null}
    {attendees.length ? <section aria-label="Attendees" className="mt-5 border border-border bg-card p-6">
      <h2 className="flex items-baseline justify-between text-sm font-medium text-foreground">Attendees<span className="text-xs font-normal text-muted-foreground">{invited ? "Invited through Microsoft Teams" : "Not invited: invitations are sent for Teams meetings"}</span></h2>
      <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        {attendees.map((person) => <li key={person.email} className="min-w-0"><span className="block truncate text-foreground">{person.name}{person.optional ? <span className="ml-2 text-xs text-muted-foreground">Optional</span> : null}</span>{person.name !== person.email ? <span className="block truncate text-xs text-muted-foreground">{person.email}</span> : null}</li>)}
      </ul>
    </section> : null}
    {agenda.length ? <section aria-label="Agenda" className="mt-5 border border-border bg-card p-6">
      <h2 className="flex items-baseline justify-between text-sm font-medium text-foreground">Agenda{total ? <span className="text-xs font-normal text-muted-foreground">{formatMinutes(total)} planned</span> : null}</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-foreground">
        {agenda.map((item, index) => <li key={index}>{item.title}{item.minutes ? <span className="ml-2 text-xs text-muted-foreground">{formatMinutes(item.minutes)}</span> : null}</li>)}
      </ol>
    </section> : null}
  </>;
}
