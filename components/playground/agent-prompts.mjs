// Copyable coding agent prompts, by the `app` prop of <AgentPrompt />.
import { agentPrompt as square } from "./square-prompt.mjs";
import { agentPrompt as stripe } from "./stripe-prompt.mjs";

export const agentPrompts = {
  square: { title: "Square integration prompt", prompt: square },
  stripe: { title: "Stripe integration prompt", prompt: stripe },
  "square-terminal": {
    title: "Square Terminal integration prompt",
    project: "POS project",
    prompt: `Integrate Square Terminal card-present payments into this project's staff POS using Saleor.

- Inspect the existing POS code, checkout and order flow first. Ask for the Saleor API URL, channel, and register-to-Square location and device mapping if they are missing.
- Keep payment calls on the POS backend. Use a dedicated Saleor app token with HANDLE_PAYMENTS and confirm that the Terminal app allows the POS app ID and the checkout channel. Keep the token out of browser code and logs.
- Before transactionInitialize, persist the checkout ID, full checkout.totalPrice.gross.amount, idempotency key and gateway data. Send the saved amount as the top-level amount argument on the first call and every retry. Use action CHARGE, gateway saleor.app.square.terminal and gateway data with version saleor.app.square.terminal.v1, locationId, deviceId and actor.id.
- Prevent concurrent attempts across registers and restarts. Check status first if you have the transaction ID. If the start response was lost and the checkout is open, resend the saved request unchanged from the same POS app. Wait for checkout completion if in progress. If the checkout is gone, verify the charge on the existing order. On UNIQUE or an unknown outcome, reconcile before retrying. Never use a new key until the previous attempt ended without a charge and the checkout is unpaid.
- Save the transaction ID. Use transactionProcess with STATUS or CANCEL from the original POS app. Read transactionEvent.type even when data is null. Keep polling while cancellation is pending. A charge that wins the cancellation race is paid. Stop and surface unresolved payments for reconciliation before allowing another charge.
- Complete the checkout after confirmed payment if Saleor hasn't already created the order. Issue refunds in Square and reconcile the refund in Saleor.
- Verify with Square Sandbox virtual devices. Cover approval, failure, cancellation, and recovery after a lost response both before and after automatic order creation. Check that each successful attempt produces exactly one charge.`,
  },
};

export const agentPromptFor = (app) => {
  const entry = agentPrompts[app];
  if (!entry)
    throw new Error(
      `Unknown agent prompt "${app}". Use one of: ${Object.keys(agentPrompts).join(", ")}`,
    );
  return entry;
};

export const agentPromptMarkdown = (app) => `Copy this prompt into your coding agent:

\`\`\`text
${agentPromptFor(app).prompt}
\`\`\`
`;
