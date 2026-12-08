-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "documentId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Payment_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Reminder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "documentId" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "date" DATETIME NOT NULL,
    "dueDate" DATETIME NOT NULL,
    "feeCents" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Reminder_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Document" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "number" TEXT NOT NULL,
    "title" TEXT,
    "issueDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueDate" DATETIME,
    "currency" TEXT NOT NULL DEFAULT 'CHF',
    "exchangeRate" REAL,
    "notes" TEXT,
    "reference" TEXT,
    "discountPercent" REAL NOT NULL DEFAULT 0,
    "discountCents" INTEGER NOT NULL DEFAULT 0,
    "subtotalCents" INTEGER NOT NULL DEFAULT 0,
    "vatCents" INTEGER NOT NULL DEFAULT 0,
    "totalCents" INTEGER NOT NULL DEFAULT 0,
    "sourceQuoteId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "creditedInvoiceId" TEXT,
    CONSTRAINT "Document_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Document_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Document_sourceQuoteId_fkey" FOREIGN KEY ("sourceQuoteId") REFERENCES "Document" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Document_creditedInvoiceId_fkey" FOREIGN KEY ("creditedInvoiceId") REFERENCES "Document" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Document" ("clientId", "createdAt", "currency", "dueDate", "id", "issueDate", "notes", "number", "reference", "sourceQuoteId", "status", "subtotalCents", "title", "totalCents", "type", "updatedAt", "userId", "vatCents") SELECT "clientId", "createdAt", "currency", "dueDate", "id", "issueDate", "notes", "number", "reference", "sourceQuoteId", "status", "subtotalCents", "title", "totalCents", "type", "updatedAt", "userId", "vatCents" FROM "Document";
DROP TABLE "Document";
ALTER TABLE "new_Document" RENAME TO "Document";
CREATE INDEX "Document_sourceQuoteId_idx" ON "Document"("sourceQuoteId");
CREATE INDEX "Document_creditedInvoiceId_idx" ON "Document"("creditedInvoiceId");
CREATE INDEX "Document_clientId_idx" ON "Document"("clientId");
CREATE INDEX "Document_userId_type_idx" ON "Document"("userId", "type");
CREATE UNIQUE INDEX "Document_userId_number_key" ON "Document"("userId", "number");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Payment_documentId_idx" ON "Payment"("documentId");

-- CreateIndex
CREATE INDEX "Reminder_documentId_idx" ON "Reminder"("documentId");

-- Factures marquées « Payée » avant l'ajout du suivi des paiements :
-- on crée le paiement correspondant (date = dernière modification) pour que le solde soit à 0.
INSERT INTO "Payment" ("id", "documentId", "date", "amountCents", "note", "createdAt")
SELECT 'legacy_' || d."id", d."id", substr(d."updatedAt", 1, 10) || 'T00:00:00.000+00:00', d."totalCents",
       'Paiement enregistré avant la mise à jour', d."updatedAt"
FROM "Document" d
WHERE d."type" = 'INVOICE' AND d."status" = 'PAID'
  AND NOT EXISTS (SELECT 1 FROM "Payment" p WHERE p."documentId" = d."id");
