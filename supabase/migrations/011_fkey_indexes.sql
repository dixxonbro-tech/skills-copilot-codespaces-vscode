-- =============================================================================
-- Zyntune Performance Fixes
-- Migration: 011_fkey_indexes.sql
-- Creates covering indexes for all foreign keys to improve join/delete performance
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_profiles_id ON public.profiles(id);
CREATE INDEX IF NOT EXISTS idx_agencies_owner_id ON public.agencies(owner_id);
CREATE INDEX IF NOT EXISTS idx_agency_settings_owner_id ON public.agency_settings(owner_id);
CREATE INDEX IF NOT EXISTS idx_events_agency_id ON public.events(agency_id);
CREATE INDEX IF NOT EXISTS idx_vendors_agency_id ON public.vendors(agency_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_event_id ON public.activity_log(event_id);
CREATE INDEX IF NOT EXISTS idx_ledger_items_agency_id ON public.ledger_items(agency_id);
CREATE INDEX IF NOT EXISTS idx_ledger_items_vendor_id ON public.ledger_items(vendor_id);
CREATE INDEX IF NOT EXISTS idx_documents_agency_id ON public.documents(agency_id);
CREATE INDEX IF NOT EXISTS idx_inventory_items_agency_id ON public.inventory_items(agency_id);
CREATE INDEX IF NOT EXISTS idx_decor_kits_owner_id ON public.decor_kits(owner_id);
CREATE INDEX IF NOT EXISTS idx_decor_kits_agency_id ON public.decor_kits(agency_id);
CREATE INDEX IF NOT EXISTS idx_contracts_agency_id ON public.contracts(agency_id);
CREATE INDEX IF NOT EXISTS idx_contracts_document_id ON public.contracts(document_id);
CREATE INDEX IF NOT EXISTS idx_crm_contacts_agency_id ON public.crm_contacts(agency_id);
CREATE INDEX IF NOT EXISTS idx_booking_leads_agency_id ON public.booking_leads(agency_id);
CREATE INDEX IF NOT EXISTS idx_booking_leads_converted_event_id ON public.booking_leads(converted_event_id);
CREATE INDEX IF NOT EXISTS idx_booking_leads_converted_contact_id ON public.booking_leads(converted_contact_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_owner_id ON public.support_tickets(owner_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_agency_id ON public.support_tickets(agency_id);
CREATE INDEX IF NOT EXISTS idx_support_messages_sender_id ON public.support_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_staff_agency_id ON public.staff(agency_id);
CREATE INDEX IF NOT EXISTS idx_staff_profile_id ON public.staff(profile_id);
CREATE INDEX IF NOT EXISTS idx_event_staff_assignments_staff_id ON public.event_staff_assignments(staff_id);
CREATE INDEX IF NOT EXISTS idx_event_staff_assignments_owner_id ON public.event_staff_assignments(owner_id);
CREATE INDEX IF NOT EXISTS idx_event_vendors_vendor_id ON public.event_vendors(vendor_id);
CREATE INDEX IF NOT EXISTS idx_event_vendors_owner_id ON public.event_vendors(owner_id);
CREATE INDEX IF NOT EXISTS idx_event_timeline_owner_id ON public.event_timeline(owner_id);
CREATE INDEX IF NOT EXISTS idx_event_timeline_assigned_vendor_id ON public.event_timeline(assigned_vendor_id);
CREATE INDEX IF NOT EXISTS idx_event_timeline_assigned_staff_id ON public.event_timeline(assigned_staff_id);
CREATE INDEX IF NOT EXISTS idx_dj_setlists_event_id ON public.dj_setlists(event_id);
CREATE INDEX IF NOT EXISTS idx_dj_setlists_owner_id ON public.dj_setlists(owner_id);
CREATE INDEX IF NOT EXISTS idx_dj_tracks_owner_id ON public.dj_tracks(owner_id);
CREATE INDEX IF NOT EXISTS idx_templates_agency_id ON public.templates(agency_id);
CREATE INDEX IF NOT EXISTS idx_event_guests_owner_id ON public.event_guests(owner_id);
CREATE INDEX IF NOT EXISTS idx_music_requests_owner_id ON public.music_requests(owner_id);
CREATE INDEX IF NOT EXISTS idx_vendor_reviews_owner_id ON public.vendor_reviews(owner_id);

-- Missing indexes for tables not currently tracked in SQL migrations (manual/orphaned tables)
CREATE INDEX IF NOT EXISTS idx_agency_invitations_invited_by ON public.agency_invitations(invited_by);
CREATE INDEX IF NOT EXISTS idx_agency_members_user_id ON public.agency_members(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_cues_item_id ON public.ai_cues(item_id);
CREATE INDEX IF NOT EXISTS idx_campaign_logs_campaign_id ON public.campaign_logs(campaign_id);
CREATE INDEX IF NOT EXISTS idx_invoice_line_items_invoice_id ON public.invoice_line_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoices_client_id ON public.invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_item_assignments_user_id ON public.item_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice_id ON public.payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_profiles_agency ON public.profiles(agency_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON public.tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_created_by ON public.tasks(created_by);
CREATE INDEX IF NOT EXISTS idx_timeline_items_phase_id ON public.timeline_items(phase_id);
CREATE INDEX IF NOT EXISTS idx_vendor_magic_links_created_by ON public.vendor_magic_links(created_by);
CREATE INDEX IF NOT EXISTS idx_vendor_magic_links_vendor_id ON public.vendor_magic_links(vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_splits_vendor_id ON public.vendor_splits(vendor_id);
