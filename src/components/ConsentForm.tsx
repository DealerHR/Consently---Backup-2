import React, { useState } from 'react'
import { useRef, useEffect } from 'react'
import SignatureCanvas from 'react-signature-canvas'
import { supabase, ConsentRecord } from '../lib/supabase'
import { CheckCircle, AlertCircle, FileText, User, Mail, Phone, Building } from 'lucide-react'

const DATA_COLLECTION_TERMS = `
TERMS AND CONDITIONS FOR DATA COLLECTION AND PROCESSING

1. CONSENT TO DATA COLLECTION
By checking the consent box below, you acknowledge that you have read, understood, and agree to the collection and processing of your personal information as outlined in these terms.

2. DATA WE COLLECT
We collect the following information from you:
- Full Name (as appears on Aadhar Card)
- Mobile Number (linked with Aadhar Card)
- Employee ID
- Dealership Name
- Dealership City
- Omnicard Registration Status
- Timestamp of consent
- IP address and browser information (for security and legal compliance)

3. PURPOSE OF DATA COLLECTION
Your personal information will be used for the following purposes:
- To process incentive payments through the Omnicard platform
- To verify your identity and eligibility for the incentive program
- To maintain records for compliance and audit purposes
- To comply with legal and regulatory requirements
- To maintain records of consent for legal enforceability

4. DATA STORAGE AND SECURITY
Your personal information will be:
- Stored securely using industry-standard encryption
- Retained for a period of 7 years from the date of consent
- Protected against unauthorized access, disclosure, or misuse
- Processed in accordance with applicable data protection laws

5. YOUR RIGHTS
You have the right to:
- Access your personal information we hold
- Request correction of inaccurate information
- Request deletion of your information (subject to legal retention requirements)
- Withdraw consent at any time (though this may affect our ability to provide services)
- Lodge a complaint with relevant data protection authorities

6. DATA SHARING
We will not sell, rent, or trade your personal information to third parties. We may share your information only:
- With your explicit consent
- With Omnicard platform for incentive disbursement purposes
- To comply with legal obligations
- With trusted service providers who assist us in our operations (under strict confidentiality agreements)

7. COOKIES AND TRACKING
Our website may use cookies and similar technologies to enhance your experience and for analytics purposes.

8. UPDATES TO THESE TERMS
We may update these terms from time to time. Any changes will be posted on our website with a new version date.

9. CONTACT INFORMATION
If you have any questions about these terms or wish to exercise your rights, please contact us at:
LearnTech Consulting LLP
Email: info@learntechconsulting.in

10. LEGAL BASIS
This consent form provides the legal basis for processing your personal information under applicable data protection laws including GDPR, CCPA, and other relevant regulations.
`

const INCENTIVE_PROGRAM_TERMS = `
Incentive Program – Terms & Conditions

By accepting the incentive disbursed by LearnTech Consulting ("LTC"), you agree to the following:

1. No Employment Relationship
Rewards do not create or imply any employer–employee relationship between you and LTC or LTC's client.

2. No Entitlement to Benefits
Rewards are voluntary performance-linked rewards. As you are not an employee of LTC or LTC's client you are not entitled to PF, ESI, gratuity, bonus, leave encashment, or any other statutory/contractual benefits from LTC or LTC's client.

3. Eligibility & Disbursal
Rewards are paid strictly on the basis of the number of vehicles sold by you personally and/or other performance parameters set and verified by LTC's client from time to time. The eligibility criteria will vary and will be commnucated to you directly from LTC through common communication channels. The Dealer has no claim, role, or right in relation to these Rewards.

4. Direct Contractual Payment
You acknowledge and agree that this incentive is a direct contractual payment between LTC's client (the Company) and you, and the Dealer has no right, title, interest, or claim over such incentive.

5. Tax Compliance
You are solely responsible for any tax liability arising therefrom under the Income-tax Act, 1961. LTC or LTC's client will deduct applicable TDS, if any, in accordance with law.

6. No Claim Against Dealer
You waive any right to claim such Rewards from the Dealer or to treat them as Dealer-linked benefits.

7. Personal Data
You consent to the use and retention of your personal data (name, PAN, bank details, sales performance) solely for administering this program.

8. Finality
The amounts disbursed and these terms are final and binding.
`

interface City {
  id: string
  name: string
}

interface Dealership {
  id: string
  name: string
  city_id: string
  cities?: {
    name: string
  }
}

interface FormData {
  fullNameAadhar: string
  aadharCardNumber: string
  mobileNumberAadhar: string
  employeeId: string
  dealershipId: string
  cityId: string
  omnicardRegistered: boolean
  consentGivenDataCollection: boolean
  consentGivenIncentiveProgram: boolean
  signatureData?: string
}

export default function ConsentForm() {
  const [formData, setFormData] = useState<FormData>({
    fullNameAadhar: '',
    aadharCardNumber: '',
    mobileNumberAadhar: '',
    employeeId: '',
    dealershipId: '',
    cityId: '',
    omnicardRegistered: false,
    consentGivenDataCollection: false,
    consentGivenIncentiveProgram: false,
    signatureData: undefined
  })
  
  const [cities, setCities] = useState<City[]>([])
  const [dealerships, setDealerships] = useState<Dealership[]>([])
  const [filteredDealerships, setFilteredDealerships] = useState<Dealership[]>([])
  const [loadingMasterData, setLoadingMasterData] = useState(true)
  const [masterDataError, setMasterDataError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [hasScrolledToBottomDataCollection, setHasScrolledToBottomDataCollection] = useState(false)
  const [hasScrolledToBottomIncentiveProgram, setHasScrolledToBottomIncentiveProgram] = useState(false)
  const [hasSigned, setHasSigned] = useState(false)
  const sigCanvas = useRef<any>(null)

  // Fetch master data on component mount
  useEffect(() => {
    const fetchMasterData = async () => {
      setLoadingMasterData(true)
      setMasterDataError('')
      
      try {
        // Fetch cities
        const { data: citiesData, error: citiesError } = await supabase
          .from('cities')
          .select('*')
          .order('name', { ascending: true })

        if (citiesError) {
          throw new Error(`Failed to fetch cities: ${citiesError.message}`)
        }

        // Fetch dealerships with city names
        const { data: dealershipsData, error: dealershipsError } = await supabase
          .from('dealerships')
          .select(`
            *,
            cities (
              name
            )
          `)
          .order('name', { ascending: true })

        if (dealershipsError) {
          throw new Error(`Failed to fetch dealerships: ${dealershipsError.message}`)
        }

        setCities(citiesData || [])
        setDealerships(dealershipsData || [])
      } catch (err: any) {
        console.error('Error fetching master data:', err)
        setMasterDataError(err.message || 'Failed to fetch master data')
      } finally {
        setLoadingMasterData(false)
      }
    }

    fetchMasterData()
  }, [])

  // Filter dealerships based on selected city
  useEffect(() => {
    if (formData.cityId && dealerships.length > 0) {
      const filtered = dealerships.filter(dealership => dealership.city_id === formData.cityId)
      setFilteredDealerships(filtered)
    } else {
      setFilteredDealerships([])
    }
    
    // Reset dealership selection if city changes
    if (formData.dealershipId && formData.cityId) {
      const selectedDealership = dealerships.find(d => d.id === formData.dealershipId)
      if (selectedDealership && selectedDealership.city_id !== formData.cityId) {
        setFormData(prev => ({ ...prev, dealershipId: '' }))
      }
    }
  }, [formData.cityId, dealerships, formData.dealershipId])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleTermsScroll = (e: React.UIEvent<HTMLDivElement>, termType: 'dataCollection' | 'incentiveProgram') => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget
    if (scrollTop + clientHeight >= scrollHeight - 10) {
      if (termType === 'dataCollection') {
        setHasScrolledToBottomDataCollection(true)
      } else {
        setHasScrolledToBottomIncentiveProgram(true)
      }
    }
  }

  const getBrowserInfo = () => {
    return {
      userAgent: navigator.userAgent,
      // Note: Getting IP address client-side is not directly possible
      // This would typically be done server-side
      ipAddress: null
    }
  }

  const validateForm = (): boolean => {
    if (!formData.fullNameAadhar.trim()) {
      setErrorMessage('Full name as appears on Aadhar Card is required')
      return false
    }
    if (!formData.aadharCardNumber.trim()) {
      setErrorMessage('Aadhar card number is required')
      return false
    }
    if (!/^\d{4}\s?\d{4}\s?\d{4}$/.test(formData.aadharCardNumber.trim().replace(/\s/g, ''))) {
      setErrorMessage('Please enter a valid 12-digit Aadhar card number')
      return false
    }
    if (!formData.mobileNumberAadhar.trim()) {
      setErrorMessage('Mobile number linked with Aadhar Card is required')
      return false
    }
    if (!formData.employeeId.trim()) {
      setErrorMessage('Employee ID is required')
      return false
    }
    if (!formData.dealershipId) {
      setErrorMessage('Dealership name is required')
      return false
    }
    if (!formData.cityId) {
      setErrorMessage('Dealership city is required')
      return false
    }
    if (!/^[6-9]\d{9}$/.test(formData.mobileNumberAadhar.trim())) {
      setErrorMessage('Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9')
      return false
    }
    if (!hasScrolledToBottomDataCollection) {
      setErrorMessage('Please read through the complete data collection terms and conditions')
      return false
    }
    if (!hasScrolledToBottomIncentiveProgram) {
      setErrorMessage('Please read through the complete incentive program terms and conditions')
      return false
    }
    if (!formData.consentGivenDataCollection) {
      setErrorMessage('You must provide consent for data collection and processing')
      return false
    }
    if (!formData.consentGivenIncentiveProgram) {
      setErrorMessage('You must provide consent for the incentive program terms')
      return false
    }
    if (!hasSigned || (sigCanvas.current && sigCanvas.current.isEmpty())) {
      setErrorMessage('Please provide your digital signature')
      return false
    }
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage('')
    
    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)
    
    try {
      const browserInfo = getBrowserInfo()
      
      // Get signature data
      let signatureData = null
      if (sigCanvas.current && !sigCanvas.current.isEmpty()) {
        signatureData = sigCanvas.current.getTrimmedCanvas().toDataURL('image/png')
      }
      
      // Get selected city and dealership names
      const selectedCity = cities.find(city => city.id === formData.cityId)
      const selectedDealership = dealerships.find(dealership => dealership.id === formData.dealershipId)
      
      const consentRecordData = {
        full_name_aadhar: formData.fullNameAadhar.trim(),
        aadhar_card_number: formData.aadharCardNumber.trim().replace(/\s/g, ''),
        mobile_number_aadhar: formData.mobileNumberAadhar.trim(),
        employee_id: formData.employeeId.trim(),
        dealership_name: selectedDealership?.name || '',
        dealership_city: selectedCity?.name || '',
        omnicard_registered: formData.omnicardRegistered,
        consent_given: formData.consentGivenDataCollection,
        incentive_terms_consent_given: formData.consentGivenIncentiveProgram,
        terms_version: 'v1.0',
        user_agent: browserInfo.userAgent,
        consent_timestamp: new Date().toISOString(),
        signature_data: signatureData
        // IP address will be captured by the Edge Function
      }

      // Use Edge Function to capture IP address and insert record
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/record-consent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify(consentRecordData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to record consent')
      }

      setSubmitStatus('success')
    } catch (error: any) {
      console.error('Error submitting consent:', error)
      setErrorMessage(error.message || 'An error occurred while submitting your consent')
      setSubmitStatus('error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const clearSignature = () => {
    if (sigCanvas.current) {
      sigCanvas.current.clear()
      setHasSigned(false)
    }
  }

  const handleSignatureEnd = () => {
    setHasSigned(true)
  }

  if (submitStatus === 'success') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="flex justify-center mb-6">
            <CheckCircle className="h-16 w-16 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Consent Recorded Successfully</h2>
          <p className="text-gray-600 mb-6">
            Thank you for providing your consent. Your information has been securely recorded 
            and you will receive a confirmation email shortly.
          </p>
          <p className="text-sm text-gray-500">
            Consent recorded on: {new Date().toLocaleString()}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-6">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {/* Header */}
          <div className="bg-white text-gray-800 p-4">
            <div className="flex flex-col md:flex-row items-center justify-center mb-6 space-y-4 md:space-x-6 md:space-y-0">
              <img 
                src="/image.png" 
                alt="LearnTech Consulting Logo" 
                className="h-18 w-28 md:h-20 md:w-32 object-contain bg-white rounded-lg p-2 border border-gray-200"
              />
              <div className="text-center bg-gray-50 text-gray-800 p-3 rounded-lg w-full md:w-auto border border-gray-200">
                <h1 className="text-lg md:text-xl font-bold mb-1 text-gray-800">LearnTech Consulting LLP</h1>
                <h2 className="text-base md:text-lg font-semibold text-gray-600">Incentive Program Consent Form</h2>
              </div>
            </div>
            <div className="flex items-center justify-center">
              <FileText className="h-6 w-6 mr-2 text-gray-600" />
              <p className="text-gray-600 text-center text-sm">
                Please provide your details and review the incentive program terms before providing consent.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-8">
            {/* Personal Information Section */}
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <User className="h-5 w-5 mr-2" />
                Participant Information
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="fullNameAadhar" className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name (as appears on Aadhar Card) *
                  </label>
                  <input
                    type="text"
                    id="fullNameAadhar"
                    name="fullNameAadhar"
                    value={formData.fullNameAadhar}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="Enter your full name as on Aadhar Card"
                  />
                </div>

                <div>
                  <label htmlFor="aadharCardNumber" className="block text-sm font-medium text-gray-700 mb-2">
                    Aadhar Card Number *
                  </label>
                  <input
                    type="text"
                    id="aadharCardNumber"
                    name="aadharCardNumber"
                    value={formData.aadharCardNumber}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="Enter your 12-digit Aadhar number (e.g., 1234 5678 9012)"
                    maxLength={14}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Enter 12 digits with or without spaces
                  </p>
                </div>

                <div>
                  <label htmlFor="mobileNumberAadhar" className="block text-sm font-medium text-gray-700 mb-2">
                    <Phone className="inline h-4 w-4 mr-1" />
                    Mobile Number (linked with Aadhar Card) *
                  </label>
                  <input
                    type="tel"
                    id="mobileNumberAadhar"
                    name="mobileNumberAadhar"
                    value={formData.mobileNumberAadhar}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="Enter your 10-digit mobile number (e.g., 9876543210)"
                    maxLength={10}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Must be 10 digits starting with 6, 7, 8, or 9
                  </p>
                  <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                    <p className="text-sm text-yellow-800 flex items-center">
                      <AlertCircle className="h-4 w-4 mr-2 flex-shrink-0" />
                      <strong>Important:</strong> Please ensure this mobile number is the same one you use for your Omnicard registration.
                    </p>
                  </div>
                </div>

                <div>
                  <label htmlFor="employeeId" className="block text-sm font-medium text-gray-700 mb-2">
                    Employee ID *
                  </label>
                  <input
                    type="text"
                    id="employeeId"
                    name="employeeId"
                    value={formData.employeeId}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="Enter your employee ID"
                  />
                </div>

                <div>
                  <label htmlFor="cityId" className="block text-sm font-medium text-gray-700 mb-2">
                    <Building className="inline h-4 w-4 mr-1" />
                    Dealership City *
                  </label>
                  {loadingMasterData ? (
                    <div className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 flex items-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                      <span className="text-gray-500">Loading cities...</span>
                    </div>
                  ) : masterDataError ? (
                    <div className="w-full px-4 py-3 border border-red-300 rounded-lg bg-red-50 text-red-700">
                      Error loading cities. Please refresh the page.
                    </div>
                  ) : (
                    <select
                      id="cityId"
                      name="cityId"
                      value={formData.cityId}
                      onChange={handleSelectChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    >
                      <option value="">Select your dealership city</option>
                      {cities.map((city) => (
                        <option key={city.id} value={city.id}>
                          {city.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label htmlFor="dealershipId" className="block text-sm font-medium text-gray-700 mb-2">
                    <Building className="inline h-4 w-4 mr-1" />
                    Dealership Name *
                  </label>
                  {!formData.cityId ? (
                    <div className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-500">
                      Please select a city first
                    </div>
                  ) : filteredDealerships.length === 0 ? (
                    <div className="w-full px-4 py-3 border border-yellow-300 rounded-lg bg-yellow-50 text-yellow-700">
                      No dealerships available in selected city
                    </div>
                  ) : (
                    <select
                      id="dealershipId"
                      name="dealershipId"
                      value={formData.dealershipId}
                      onChange={handleSelectChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    >
                      <option value="">Select your dealership</option>
                      {filteredDealerships.map((dealership) => (
                        <option key={dealership.id} value={dealership.id}>
                          {dealership.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Show selected dealership info */}
              {formData.dealershipId && formData.cityId && (
                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h4 className="text-sm font-semibold text-blue-900 mb-2">Selected Dealership Details:</h4>
                  <div className="text-sm text-blue-800">
                    <p><strong>Dealership:</strong> {dealerships.find(d => d.id === formData.dealershipId)?.name}</p>
                    <p><strong>City:</strong> {cities.find(c => c.id === formData.cityId)?.name}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Move the rest of the form fields here */}
            <div className="mb-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <div className="flex items-start space-x-3">
                    <input
                      type="checkbox"
                      id="omnicardRegistered"
                      name="omnicardRegistered"
                      checked={formData.omnicardRegistered}
                      onChange={handleInputChange}
                      className="mt-1 h-5 w-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <label htmlFor="omnicardRegistered" className="text-sm text-gray-700 leading-relaxed">
                      <strong>I have already registered on Omnicard platform</strong>
                      <p className="text-xs text-gray-500 mt-1">
                        If you haven't registered yet, please visit Omnicard and create your account using the same mobile number provided above.
                      </p>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {!formData.omnicardRegistered && (
              <div className="mb-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center mb-2">
                  <AlertCircle className="h-5 w-5 text-blue-600 mr-2" />
                  <h3 className="text-lg font-semibold text-blue-900">Omnicard Registration Required</h3>
                </div>
                <p className="text-blue-800 mb-3">
                  To receive your incentive payment, you must register on the Omnicard platform. Please complete your registration before submitting this consent form.
                </p>
                <div className="text-sm text-blue-700">
                  <p className="mb-1"><strong>Important:</strong> Use the same mobile number for Omnicard registration as provided in this form.</p>
                  <p>Your incentive will be disbursed to your Omnicard electronic wallet once processed.</p>
                </div>
              </div>
            )}

            {/* Data Collection Terms and Conditions Section */}
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Data Collection Terms and Conditions</h2>
              <div
                className="h-48 overflow-y-auto p-6 bg-gray-50 border border-gray-300 rounded-lg text-sm leading-relaxed"
                onScroll={(e) => handleTermsScroll(e, 'dataCollection')}
              >
                <div className="whitespace-pre-line">{DATA_COLLECTION_TERMS}</div>
              </div>
              <p className="text-sm text-gray-600 mt-2">
                {hasScrolledToBottomDataCollection ? (
                  <span className="text-green-600 flex items-center">
                    <CheckCircle className="h-4 w-4 mr-1" />
                    You have read through the complete data collection terms
                  </span>
                ) : (
                  "Please scroll through and read the complete data collection terms above"
                )}
              </p>
              
              {/* Data Collection Consent Checkbox */}
              <div className="mt-4">
                <div className="flex items-start space-x-3">
                  <input
                    type="checkbox"
                    id="consentGivenDataCollection"
                    name="consentGivenDataCollection"
                    checked={formData.consentGivenDataCollection}
                    onChange={handleInputChange}
                    disabled={!hasScrolledToBottomDataCollection}
                    className="mt-1 h-5 w-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 disabled:opacity-50"
                  />
                  <label htmlFor="consentGivenDataCollection" className="text-sm text-gray-700 leading-relaxed">
                    <strong>I hereby provide my explicit consent</strong> for the collection, processing, and storage of my personal information as outlined in the data collection terms and conditions above.
                  </label>
                </div>
              </div>
            </div>

            {/* Incentive Program Terms and Conditions Section */}
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Incentive Program Terms and Conditions</h2>
              <div
                className="h-48 overflow-y-auto p-6 bg-gray-50 border border-gray-300 rounded-lg text-sm leading-relaxed"
                onScroll={(e) => handleTermsScroll(e, 'incentiveProgram')}
              >
                <div className="whitespace-pre-line">{INCENTIVE_PROGRAM_TERMS}</div>
              </div>
              <p className="text-sm text-gray-600 mt-2">
                {hasScrolledToBottomIncentiveProgram ? (
                  <span className="text-green-600 flex items-center">
                    <CheckCircle className="h-4 w-4 mr-1" />
                    You have read through the complete incentive program terms
                  </span>
                ) : (
                  "Please scroll through and read the complete incentive program terms above"
                )}
              </p>
              
              {/* Incentive Program Consent Checkbox */}
              <div className="mt-4">
                <div className="flex items-start space-x-3">
                  <input
                    type="checkbox"
                    id="consentGivenIncentiveProgram"
                    name="consentGivenIncentiveProgram"
                    checked={formData.consentGivenIncentiveProgram}
                    onChange={handleInputChange}
                    disabled={!hasScrolledToBottomIncentiveProgram}
                    className="mt-1 h-5 w-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 disabled:opacity-50"
                  />
                  <label htmlFor="consentGivenIncentiveProgram" className="text-sm text-gray-700 leading-relaxed">
                    <strong>I hereby provide my explicit consent</strong> to participate in the incentive program and agree to all the terms and conditions outlined above for the incentive program.
                  </label>
                </div>
              </div>
            </div>

            {/* Final Consent Summary */}
            <div className="mb-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="text-lg font-semibold text-blue-900 mb-2">Consent Summary</h3>
              <p className="text-blue-800 text-sm leading-relaxed">
                By providing both consents above, you confirm that you are at least 18 years of age, have the authority to provide this consent, 
                understand the implications of providing your personal information, and have had adequate time to review these terms. 
                Both consents are legally binding and will be recorded with timestamps for legal enforceability.
              </p>
            </div>

            {/* Digital Signature Section */}
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                <FileText className="h-5 w-5 mr-2" />
                Digital Signature
              </h2>
              <div className="p-6 bg-gray-50 border border-gray-300 rounded-lg">
                <p className="text-sm text-gray-700 mb-4">
                  Please provide your digital signature below. You can sign using your finger on mobile devices or your mouse/trackpad on desktop.
                </p>
                
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Signature *
                  </label>
                  <div className="border-2 border-gray-300 rounded-lg bg-white">
                    <SignatureCanvas
                      ref={sigCanvas}
                      canvasProps={{
                        className: 'w-full h-48 rounded-lg',
                        style: { width: '100%', height: '192px' }
                      }}
                      backgroundColor="white"
                      penColor="black"
                      onEnd={handleSignatureEnd}
                    />
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <p className="text-xs text-gray-500">
                      {hasSigned ? (
                        <span className="text-green-600 flex items-center">
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Signature captured
                        </span>
                      ) : (
                        "Please sign in the box above"
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={clearSignature}
                      className="px-3 py-1 text-sm bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors"
                    >
                      Clear Signature
                    </button>
                  </div>
                </div>
                
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                  <p className="text-sm text-blue-800">
                    <strong>Legal Notice:</strong> By providing your digital signature, you confirm that you are the person named in this form and that you agree to be legally bound by this consent. Your signature will be securely stored as evidence of your consent.
                  </p>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center text-red-700">
                <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
                <span className="text-sm">{errorMessage}</span>
              </div>
            )}

            {/* Submit Button */}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting || !hasScrolledToBottomDataCollection || !hasScrolledToBottomIncentiveProgram || !hasSigned}
                className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isSubmitting ? 'Recording Consent...' : 'Submit Consent'}
              </button>
            </div>

            <div className="mt-4 text-xs text-gray-500 text-center">
              By submitting this form, both your consents and digital signature will be recorded with timestamps and browser information for legal compliance.
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}