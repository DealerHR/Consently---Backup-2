import { jsPDF } from 'jspdf'

export interface ConsentPdfData {
  id?: string
  full_name_aadhar: string
  aadhar_card_number: string
  mobile_number_aadhar: string
  employee_id: string
  dealership_name: string
  dealership_city: string
  omnicard_registered: boolean
  consent_given: boolean
  incentive_terms_consent_given: boolean
  terms_version: string
  ip_address?: string
  user_agent?: string
  consent_timestamp: string
  signature_image_url?: string
  signature_data_url?: string
}

export const generateConsentPdf = async (data: ConsentPdfData): Promise<void> => {
  const consentDate = new Date(data.consent_timestamp)
  const formattedDate = consentDate.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })

  // Create new PDF document
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: false
  })

  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 20
  const contentWidth = pageWidth - (margin * 2)
  let yPosition = margin

  // Helper function to add text with word wrapping
  const addText = (text: string, fontSize: number = 10, isBold: boolean = false, align: 'left' | 'center' | 'right' = 'left') => {
    doc.setFontSize(fontSize)
    doc.setFont('helvetica', isBold ? 'bold' : 'normal')
    
    if (align === 'center') {
      doc.text(text, pageWidth / 2, yPosition, { align: 'center' })
    } else if (align === 'right') {
      doc.text(text, pageWidth - margin, yPosition, { align: 'right' })
    } else {
      const lines = doc.splitTextToSize(text, contentWidth)
      doc.text(lines, margin, yPosition)
      yPosition += (lines.length - 1) * (fontSize * 0.35)
    }
    yPosition += fontSize * 0.5
  }

  // Helper function to add a new page if needed
  const checkPageBreak = (requiredSpace: number = 20) => {
    if (yPosition + requiredSpace > pageHeight - margin) {
      doc.addPage()
      yPosition = margin
    }
  }

  // Header
  addText('LearnTech Consulting LLP', 18, true, 'center')
  yPosition += 5
  addText('Incentive Program Consent Record', 14, true, 'center')
  yPosition += 5
  addText(`Document ID: ${data.id || 'N/A'} | Generated: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`, 8, false, 'center')
  yPosition += 10

  // Draw header line
  doc.setLineWidth(0.5)
  doc.line(margin, yPosition, pageWidth - margin, yPosition)
  yPosition += 15

  // Participant Information Section
  addText('Participant Information', 14, true)
  yPosition += 5

  const participantInfo = [
    ['Full Name (as per Aadhar Card):', data.full_name_aadhar],
    ['Aadhar Card Number:', data.aadhar_card_number],
    ['Mobile Number (linked with Aadhar):', data.mobile_number_aadhar],
    ['Employee ID:', data.employee_id],
    ['Dealership Name:', data.dealership_name],
    ['Dealership City:', data.dealership_city],
    ['Omnicard Registration Status:', data.omnicard_registered ? 'Registered' : 'Not Registered'],
    ['Consent Date & Time:', `${formattedDate} (IST)`]
  ]

  participantInfo.forEach(([label, value]) => {
    checkPageBreak(15)
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.text(label, margin, yPosition)
    doc.setFont('helvetica', 'normal')
    const valueLines = doc.splitTextToSize(value, contentWidth - 60)
    doc.text(valueLines, margin + 60, yPosition)
    yPosition += Math.max(10, valueLines.length * 4)
  })

  yPosition += 10

  // Data Collection Consent Section
  checkPageBreak(30)
  addText('Data Collection Terms and Conditions', 14, true)
  yPosition += 5

  const dataTerms = `TERMS AND CONDITIONS FOR DATA COLLECTION AND PROCESSING

1. CONSENT TO DATA COLLECTION
By checking the consent box below, you acknowledge that you have read, understood, and agree to the collection and processing of your personal information as outlined in these terms.

2. DATA WE COLLECT
We collect the following information from you:
- Full Name (as appears on Aadhar Card)
- Mobile Number (linked with Aadhar Card)
- Employee ID, Dealership Name, Dealership City
- Omnicard Registration Status
- Timestamp of consent and IP address (for security and legal compliance)

3. PURPOSE OF DATA COLLECTION
Your personal information will be used for:
- Processing incentive payments through the Omnicard platform
- Verifying your identity and eligibility for the incentive program
- Maintaining records for compliance and audit purposes
- Complying with legal and regulatory requirements

4. DATA STORAGE AND SECURITY
Your personal information will be stored securely using industry-standard encryption, retained for 7 years from the date of consent, and protected against unauthorized access.

5. YOUR RIGHTS
You have the right to access, correct, or request deletion of your information (subject to legal retention requirements), withdraw consent, and lodge complaints with data protection authorities.

6. CONTACT INFORMATION
For questions about these terms: LearnTech Consulting LLP, Email: info@learntechconsulting.in`

  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  const dataTermsLines = doc.splitTextToSize(dataTerms, contentWidth)
  
  dataTermsLines.forEach((line: string) => {
    checkPageBreak(10)
    doc.text(line, margin, yPosition)
    yPosition += 4
  })

  yPosition += 10
  checkPageBreak(20)

  // Data Collection Consent Confirmation
  doc.setFillColor(240, 255, 240)
  doc.rect(margin, yPosition - 5, contentWidth, 15, 'F')
  doc.setDrawColor(56, 161, 105)
  doc.rect(margin, yPosition - 5, contentWidth, 15)
  addText('✓ CONSENT GIVEN: The participant has explicitly consented to the data collection and processing terms above.', 11, true, 'center')
  yPosition += 15

  // New page for incentive terms
  doc.addPage()
  yPosition = margin

  // Incentive Program Terms Section
  addText('Incentive Program Terms and Conditions', 14, true)
  yPosition += 5

  const incentiveTerms = `Incentive Program – Terms & Conditions

By accepting the incentive disbursed by LearnTech Consulting ("LTC"), you agree to the following:

1. No Employment Relationship
Rewards do not create or imply any employer–employee relationship between you and LTC or LTC's client.

2. No Entitlement to Benefits
Rewards are voluntary performance-linked rewards. You are not entitled to PF, ESI, gratuity, bonus, leave encashment, or any other statutory/contractual benefits.

3. Eligibility & Disbursal
Rewards are paid strictly based on vehicles sold by you personally and/or other performance parameters set by LTC's client. The Dealer has no claim or right in relation to these Rewards.

4. Direct Contractual Payment
This incentive is a direct contractual payment between LTC's client and you. The Dealer has no right, title, interest, or claim over such incentive.

5. Tax Compliance
You are solely responsible for any tax liability. LTC or LTC's client will deduct applicable TDS in accordance with law.

6. Personal Data
You consent to the use and retention of your personal data solely for administering this program.

7. Finality
The amounts disbursed and these terms are final and binding.`

  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  const incentiveTermsLines = doc.splitTextToSize(incentiveTerms, contentWidth)
  
  incentiveTermsLines.forEach((line: string) => {
    checkPageBreak(10)
    doc.text(line, margin, yPosition)
    yPosition += 4
  })

  yPosition += 10
  checkPageBreak(20)

  // Incentive Program Consent Confirmation
  doc.setFillColor(240, 255, 240)
  doc.rect(margin, yPosition - 5, contentWidth, 15, 'F')
  doc.setDrawColor(56, 161, 105)
  doc.rect(margin, yPosition - 5, contentWidth, 15)
  addText('✓ CONSENT GIVEN: The participant has explicitly consented to the incentive program terms and conditions above.', 11, true, 'center')
  yPosition += 15

  // Digital Signature Section
  checkPageBreak(60)
  addText('Digital Signature', 14, true)
  yPosition += 10

  if (data.signature_data_url || data.signature_image_url) {
    try {
      const signatureUrl = data.signature_data_url || data.signature_image_url
      if (signatureUrl) {
        // Add signature image
        doc.addImage(signatureUrl, 'PNG', margin + 30, yPosition, 120, 40)
        yPosition += 50
        addText(`Digital Signature of ${data.full_name_aadhar}`, 10, true, 'center')
        yPosition += 5
        addText(`Signature captured on: ${formattedDate}`, 8, false, 'center')
      }
    } catch (error) {
      console.error('Error adding signature to PDF:', error)
      addText('Signature: [Unable to embed signature image]', 10, false, 'center')
    }
  } else {
    addText('Signature: [No signature available]', 10, false, 'center')
  }

  yPosition += 20

  // Legal Notice
  checkPageBreak(30)
  doc.setFillColor(255, 243, 205)
  doc.rect(margin, yPosition - 5, contentWidth, 25, 'F')
  doc.setDrawColor(255, 234, 167)
  doc.rect(margin, yPosition - 5, contentWidth, 25)
  
  const legalNotice = 'LEGAL NOTICE: This document constitutes a legally binding consent record. The digital signature was captured at the time of consent submission and serves as evidence of the participant\'s agreement to the terms outlined in this document.'
  doc.setFontSize(9)
  doc.setFont('helvetica', 'bold')
  const legalLines = doc.splitTextToSize(legalNotice, contentWidth - 10)
  legalLines.forEach((line: string, index: number) => {
    doc.text(line, margin + 5, yPosition + (index * 4))
  })
  yPosition += 30

  // Technical Metadata
  checkPageBreak(40)
  addText('Technical Metadata (for Legal Compliance)', 12, true)
  yPosition += 5

  const metadata = [
    ['Terms Version:', data.terms_version],
    ['IP Address:', data.ip_address || 'Not captured'],
    ['Consent Timestamp (UTC):', data.consent_timestamp],
    ['Record ID:', data.id || 'Not assigned']
  ]

  doc.setFontSize(9)
  metadata.forEach(([label, value]) => {
    doc.setFont('helvetica', 'bold')
    doc.text(label, margin, yPosition)
    doc.setFont('helvetica', 'normal')
    doc.text(value, margin + 50, yPosition)
    yPosition += 6
  })

  // Footer
  yPosition = pageHeight - 30
  doc.setDrawColor(200, 200, 200)
  doc.line(margin, yPosition, pageWidth - margin, yPosition)
  yPosition += 5
  addText('LearnTech Consulting LLP', 10, true, 'center')
  addText('Email: info@learntechconsulting.in', 9, false, 'center')
  addText('This is a computer-generated document and does not require a physical signature.', 8, false, 'center')
  addText(`Document generated on: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`, 8, false, 'center')

  // Save the PDF
  const filename = `Consent_Record_${data.full_name_aadhar.replace(/\s+/g, '_')}_${consentDate.toISOString().split('T')[0]}.pdf`
  doc.save(filename)
}