'use server';

import { stripe } from '@/lib/stripe';

export interface InvoiceItemInput {
  description: string;
  amount: number; // in cents
}

export interface GenerateInvoiceParams {
  clientEmail: string;
  clientName: string;
  items: InvoiceItemInput[];
  dueDate?: Date;
}

export async function generateStripeInvoice(params: GenerateInvoiceParams) {
  try {
    // 1. Check if customer exists, or create a new one
    // In a real app, you might look up a stored customer ID. We'll search by email for now.
    const searchRes = await stripe.customers.search({
      query: `email:\'${params.clientEmail}\'`,
      limit: 1,
    });

    let customerId = searchRes.data.length > 0 ? searchRes.data[0].id : null;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: params.clientEmail,
        name: params.clientName,
      });
      customerId = customer.id;
    }

    // 2. Create the Draft Invoice
    const invoice = await stripe.invoices.create({
      customer: customerId,
      collection_method: 'send_invoice',
      days_until_due: 30, // Default to 30 days
      auto_advance: false, // Leave as draft so the planner can review it
    });

    // 3. Attach line items to the invoice
    for (const item of params.items) {
      await stripe.invoiceItems.create({
        customer: customerId,
        invoice: invoice.id,
        amount: item.amount,
        currency: 'usd',
        description: item.description,
      });
    }

    // Return the Invoice URL and details
    return {
      success: true,
      invoiceId: invoice.id,
      hosted_invoice_url: invoice.hosted_invoice_url,
      invoice_pdf: invoice.invoice_pdf,
    };
  } catch (error: any) {
    console.error('Error generating Stripe invoice:', error);
    return {
      success: false,
      error: error.message || 'Failed to generate invoice',
    };
  }
}

export async function finalizeAndSendInvoice(invoiceId: string) {
  try {
    const invoice = await stripe.invoices.finalizeInvoice(invoiceId);
    await stripe.invoices.sendInvoice(invoiceId);
    
    return {
      success: true,
      hosted_invoice_url: invoice.hosted_invoice_url,
    };
  } catch (error: any) {
    console.error('Error sending Stripe invoice:', error);
    return {
      success: false,
      error: error.message || 'Failed to send invoice',
    };
  }
}
