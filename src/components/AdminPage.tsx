import React, { useState, useEffect } from 'react'
import { supabase, ConsentRecord, signOut, getCurrentUser } from '../lib/supabase'
import { generateConsentPdf } from '../lib/pdfGenerator'
import { Download, Upload, Trash2, AlertCircle, CheckCircle, Users, Building, MapPin, FileText, LogOut, User as UserIcon, ChevronLeft, ChevronRight } from 'lucide-react'
import { User } from '@supabase/supabase-js'

interface City {
  id: string
  name: string
  created_at: string
}

interface Dealership {
  id: string
  name: string
  city_id: string
  created_at: string
  cities?: {
    name: string
  }
}

export default function AdminPage() {
  const [user, setUser] = useState<User | null>(null)
  const [consentRecords, setConsentRecords] = useState<ConsentRecord[]>([])
  const [cities, setCities] = useState<City[]>([])
  const [dealerships, setDealerships] = useState<Dealership[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cityUploadMessage, setCityUploadMessage] = useState('')
  const [dealershipUploadMessage, setDealershipUploadMessage] = useState('')
  const [downloadingPdf, setDownloadingPdf] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [recordsPerPage] = useState(10)
  const [totalRecords, setTotalRecords] = useState(0)
  const [deletingRecord, setDeletingRecord] = useState<string | null>(null)

  useEffect(() => {
    const getUser = async () => {
      const { user } = await getCurrentUser()
      setUser(user)
      if (user) {
        fetchData()
      }
    }
    getUser()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      // Fetch total count of consent records
      const { count, error: countError } = await supabase
        .from('consent_records')
        .select('*', { count: 'exact', head: true })

      if (countError) throw countError
      setTotalRecords(count || 0)

      // Fetch consent records with pagination
      const { data: consentData, error: consentError } = await supabase
        .from('consent_records')
        .select('*')
        .order('created_at', { ascending: false })
        .range((currentPage - 1) * recordsPerPage, currentPage * recordsPerPage - 1)

      if (consentError) throw consentError
      setConsentRecords(consentData || [])

      // Fetch cities
      const { data: citiesData, error: citiesError } = await supabase
        .from('cities')
        .select('*')
        .order('name', { ascending: true })

      if (citiesError) throw citiesError
      setCities(citiesData || [])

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

      if (dealershipsError) throw dealershipsError
      setDealerships(dealershipsData || [])

    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Refetch data when page changes
  useEffect(() => {
    if (user) {
      fetchData()
    }
  }, [currentPage, user])

  const handleLogout = async () => {
    try {
      await signOut()
      setUser(null)
      setConsentRecords([])
      setCities([])
      setDealerships([])
    } catch (err: any) {
      setError(err.message)
    }
  }

  const exportToCSV = () => {
    if (consentRecords.length === 0) {
      setError('No data to export')
      return
    }

    const headers = [
      'ID',
      'Full Name',
      'Aadhar Number',
      'Mobile Number',
      'Employee ID',
      'Dealership Name',
      'Dealership City',
      'Omnicard Registered',
      'Data Consent Given',
      'Incentive Consent Given',
      'Terms Version',
      'IP Address',
      'User Agent',
      'Consent Timestamp',
      'Created At',
      'Signature URL'
    ]

    const csvContent = [
      headers.join(','),
      ...consentRecords.map(record => [
        record.id,
        `"${record.full_name_aadhar}"`,
        record.aadhar_card_number,
        record.mobile_number_aadhar,
        record.employee_id,
        `"${record.dealership_name}"`,
        `"${record.dealership_city}"`,
        record.omnicard_registered,
        record.consent_given,
        record.incentive_terms_consent_given,
        record.terms_version,
        record.ip_address || '',
        `"${record.user_agent || ''}"`,
        record.consent_timestamp,
        record.created_at,
        record.signature_image_url || ''
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `consent_records_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleCityUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setCityUploadMessage('')
    
    try {
      const text = await file.text()
      const lines = text.split('\n').filter(line => line.trim())
      
      if (lines.length === 0) {
        setCityUploadMessage('Error: CSV file is empty')
        return
      }

      // Parse CSV - assume first line might be header, check if it looks like data
      const firstLine = lines[0].trim()
      const startsWithHeader = firstLine.toLowerCase().includes('city') || firstLine.toLowerCase().includes('name')
      const dataLines = startsWithHeader ? lines.slice(1) : lines

      if (dataLines.length === 0) {
        setCityUploadMessage('Error: No city data found in CSV')
        return
      }

      // Fetch existing cities from database
      const { data: existingCities, error: fetchError } = await supabase
        .from('cities')
        .select('name')

      if (fetchError) {
        throw new Error(`Failed to fetch existing cities: ${fetchError.message}`)
      }

      // Create a Set of existing city names (normalized to lowercase and trimmed)
      const existingCityNames = new Set(
        (existingCities || []).map(city => city.name.toLowerCase().trim())
      )

      // Parse and filter cities from CSV
      const newCities: { name: string }[] = []
      const duplicates: string[] = []

      for (const line of dataLines) {
        const cityName = line.trim()
        
        if (!cityName) {
          continue // Skip empty lines
        }

        const normalizedName = cityName.toLowerCase().trim()
        
        if (existingCityNames.has(normalizedName)) {
          duplicates.push(cityName)
        } else {
          newCities.push({ name: cityName })
          // Add to existing set to prevent duplicates within the same upload
          existingCityNames.add(normalizedName)
        }
      }

      // Insert only new cities
      if (newCities.length > 0) {
        // Use upsert to handle any remaining duplicates gracefully
        const { error: insertError } = await supabase
          .from('cities')
          .upsert(newCities, { 
            onConflict: 'name',
            ignoreDuplicates: true 
          })

        if (insertError) {
          throw new Error(`Database error: ${insertError.message}`)
        }
      }

      // Prepare success message
      let message = ''
      if (newCities.length > 0) {
        message += `Successfully uploaded ${newCities.length} new cities.`
      }
      if (duplicates.length > 0) {
        message += ` Skipped ${duplicates.length} duplicate cities.`
      }
      if (newCities.length === 0 && duplicates.length > 0) {
        message = 'All cities in the CSV already exist in the database.'
      }

      setCityUploadMessage(message)
      
      // Refresh cities list
      fetchData()

    } catch (error: any) {
      setCityUploadMessage(`Error: ${error.message}`)
    }

    // Reset file input
    event.target.value = ''
  }

  const handleDealershipUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setDealershipUploadMessage('')
    
    try {
      const text = await file.text()
      const lines = text.split('\n').filter(line => line.trim())
      
      if (lines.length === 0) {
        setDealershipUploadMessage('Error: CSV file is empty')
        return
      }

      // Parse CSV - expect format: dealership_name,city_name
      const firstLine = lines[0].trim()
      const startsWithHeader = firstLine.toLowerCase().includes('dealership') || firstLine.toLowerCase().includes('city')
      const dataLines = startsWithHeader ? lines.slice(1) : lines

      if (dataLines.length === 0) {
        setDealershipUploadMessage('Error: No dealership data found in CSV')
        return
      }

      // Fetch existing data
      const [existingDealershipsResult, existingCitiesResult] = await Promise.all([
        supabase.from('dealerships').select('name'),
        supabase.from('cities').select('id, name')
      ])

      if (existingDealershipsResult.error) {
        throw new Error(`Failed to fetch existing dealerships: ${existingDealershipsResult.error.message}`)
      }
      if (existingCitiesResult.error) {
        throw new Error(`Failed to fetch existing cities: ${existingCitiesResult.error.message}`)
      }

      // Create lookup structures
      const existingDealershipNames = new Set(
        (existingDealershipsResult.data || []).map(d => d.name.toLowerCase().trim())
      )
      
      const cityNameToId = new Map(
        (existingCitiesResult.data || []).map(city => [city.name.toLowerCase().trim(), city.id])
      )

      // Parse and filter dealerships from CSV
      const newDealerships: { name: string; city_id: string }[] = []
      const duplicates: string[] = []
      const errors: string[] = []

      for (const line of dataLines) {
        const parts = line.split(',').map(part => part.trim())
        
        if (parts.length < 2) {
          errors.push(`Invalid format: ${line}`)
          continue
        }

        const [dealershipName, cityName] = parts
        
        if (!dealershipName || !cityName) {
          errors.push(`Missing data: ${line}`)
          continue
        }

        const normalizedDealershipName = dealershipName.toLowerCase().trim()
        const normalizedCityName = cityName.toLowerCase().trim()
        
        if (existingDealershipNames.has(normalizedDealershipName)) {
          duplicates.push(dealershipName)
          continue
        }

        const cityId = cityNameToId.get(normalizedCityName)
        if (!cityId) {
          errors.push(`City not found: ${cityName}`)
          continue
        }

        newDealerships.push({ 
          name: dealershipName, 
          city_id: cityId 
        })
        // Add to existing set to prevent duplicates within the same upload
        existingDealershipNames.add(normalizedDealershipName)
      }

      // Insert only new dealerships
      if (newDealerships.length > 0) {
        const { error: insertError } = await supabase
          .from('dealerships')
          .insert(newDealerships)

        if (insertError) {
          throw new Error(`Database error: ${insertError.message}`)
        }
      }

      // Prepare success message
      let message = ''
      if (newDealerships.length > 0) {
        message += `Successfully uploaded ${newDealerships.length} new dealerships.`
      }
      if (duplicates.length > 0) {
        message += ` Skipped ${duplicates.length} duplicate dealerships.`
      }
      if (errors.length > 0) {
        message += ` ${errors.length} entries had errors.`
      }
      if (newDealerships.length === 0 && duplicates.length === 0 && errors.length === 0) {
        message = 'No valid dealership data found in CSV.'
      }

      setDealershipUploadMessage(message)
      
      // Refresh dealerships list
      fetchData()

    } catch (error: any) {
      setDealershipUploadMessage(`Error: ${error.message}`)
    }

    // Reset file input
    event.target.value = ''
  }

  const deleteRecord = async (recordId: string) => {
    if (!confirm('Are you sure you want to delete this consent record? This action cannot be undone.')) {
      return
    }

    setDeletingRecord(recordId)
    try {
      const { error } = await supabase
        .from('consent_records')
        .delete()
        .eq('id', recordId)

      if (error) throw error

      // Refresh data after deletion
      await fetchData()
      
      // If current page is empty after deletion and we're not on page 1, go to previous page
      if (consentRecords.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1)
      }
      
      setError('')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setDeletingRecord(null)
    }
  }

  const deleteAllRecords = async () => {
    if (!confirm('Are you sure you want to delete ALL consent records? This action cannot be undone.')) {
      return
    }

    setLoading(true)
    try {
      const { error } = await supabase
        .from('consent_records')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000') // Delete all records

      if (error) throw error

      setConsentRecords([])
      setError('')
      setTotalRecords(0)
      setCurrentPage(1)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const getImageDataUrl = async (imageUrl: string): Promise<string> => {
    try {
      const response = await fetch(imageUrl)
      const blob = await response.blob()
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = reject
        reader.readAsDataURL(blob)
      })
    } catch (error) {
      console.error('Error converting image to data URL:', error)
      return imageUrl // Fallback to original URL
    }
  }

  const handleDownloadPdf = async (record: ConsentRecord) => {
    setDownloadingPdf(record.id || '')
    try {
      let signatureDataUrl = undefined
      
      if (record.signature_image_url) {
        signatureDataUrl = await getImageDataUrl(record.signature_image_url)
      }

      const pdfData = {
        ...record,
        signature_data_url: signatureDataUrl
      }

      await generateConsentPdf(pdfData)
    } catch (error: any) {
      console.error('Error generating PDF:', error)
      setError(`Failed to generate PDF: ${error.message}`)
    } finally {
      setDownloadingPdf(null)
    }
  }

  // Calculate pagination info
  const totalPages = Math.ceil(totalRecords / recordsPerPage)
  const startRecord = (currentPage - 1) * recordsPerPage + 1
  const endRecord = Math.min(currentPage * recordsPerPage, totalRecords)

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page)
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="bg-white text-gray-800 p-6 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-bold mb-2">Admin Dashboard</h1>
                <p className="text-gray-600">Manage consent records and master data</p>
              </div>
              <div className="flex items-center space-x-4">
                <div className="flex items-center text-sm text-gray-600">
                  <UserIcon className="h-4 w-4 mr-2" />
                  <span>{user?.email}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </button>
              </div>
            </div>
          </div>

          <div className="p-8">
            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <div className="flex items-center">
                  <Users className="h-8 w-8 mr-3 text-blue-600" />
                  <div>
                    <p className="text-gray-600 text-sm">Total Consents</p>
                    <p className="text-2xl font-bold text-gray-900">{totalRecords}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <div className="flex items-center">
                  <MapPin className="h-8 w-8 mr-3 text-green-600" />
                  <div>
                    <p className="text-gray-600 text-sm">Cities</p>
                    <p className="text-2xl font-bold text-gray-900">{cities.length}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <div className="flex items-center">
                  <Building className="h-8 w-8 mr-3 text-purple-600" />
                  <div>
                    <p className="text-gray-600 text-sm">Dealerships</p>
                    <p className="text-2xl font-bold text-gray-900">{dealerships.length}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {/* Export Section */}
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                  <Download className="h-5 w-5 mr-2" />
                  Export Data
                </h2>
                <p className="text-gray-600 mb-4">
                  Download all consent records as a CSV file for analysis or backup.
                </p>
                <button
                  onClick={exportToCSV}
                  disabled={loading || consentRecords.length === 0}
                  className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Export to CSV
                </button>
              </div>

              {/* Delete Section */}
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                  <Trash2 className="h-5 w-5 mr-2" />
                  Delete All Records
                </h2>
                <p className="text-gray-600 mb-4">
                  Permanently delete all consent records. This action cannot be undone.
                </p>
                <button
                  onClick={deleteAllRecords}
                  disabled={loading || consentRecords.length === 0}
                  className="px-6 py-3 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Delete All Records
                </button>
              </div>
            </div>

            {/* Master Data Management */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {/* Cities Upload */}
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                  <Upload className="h-5 w-5 mr-2" />
                  Upload Cities
                </h2>
                <p className="text-gray-600 mb-4">
                  Upload cities from a CSV file. Format: one city name per line.
                </p>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleCityUpload}
                  className="mb-4 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
                {cityUploadMessage && (
                  <div className={`p-3 rounded-lg text-sm ${
                    cityUploadMessage.includes('Error') 
                      ? 'bg-red-50 border border-red-200 text-red-700' 
                      : 'bg-blue-50 border border-blue-200 text-blue-700'
                  }`}>
                    {cityUploadMessage}
                  </div>
                )}
              </div>

              {/* Dealerships Upload */}
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                  <Upload className="h-5 w-5 mr-2" />
                  Upload Dealerships
                </h2>
                <p className="text-gray-600 mb-4">
                  Upload dealerships from a CSV file. Format: dealership_name,city_name
                </p>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleDealershipUpload}
                  className="mb-4 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
                {dealershipUploadMessage && (
                  <div className={`p-3 rounded-lg text-sm ${
                    dealershipUploadMessage.includes('Error') 
                      ? 'bg-red-50 border border-red-200 text-red-700' 
                      : 'bg-blue-50 border border-blue-200 text-blue-700'
                  }`}>
                    {dealershipUploadMessage}
                  </div>
                )}
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center text-red-700">
                <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
                <span className="text-sm">{error}</span>
              </div>
            )}

            {/* Loading State */}
            {loading && (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-2 text-gray-600">Loading...</span>
              </div>
            )}

            {/* Consent Records Table */}
            {!loading && consentRecords.length > 0 && (
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
                  <div className="flex justify-between items-center">
                    <h2 className="text-xl font-semibold text-gray-900">Consent Records</h2>
                    <div className="text-sm text-gray-600">
                      Showing {startRecord}-{endRecord} of {totalRecords} records
                    </div>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Mobile
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Employee ID
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Dealership
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          City
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Consent Date
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {consentRecords.map((record) => (
                        <tr key={record.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {record.full_name_aadhar}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {record.mobile_number_aadhar}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {record.employee_id}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {record.dealership_name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {record.dealership_city}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(record.consent_timestamp).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              {record.consent_given && record.incentive_terms_consent_given ? (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Complete
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                  <AlertCircle className="h-3 w-3 mr-1" />
                                  Partial
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            <button
                              onClick={() => handleDownloadPdf(record)}
                              disabled={downloadingPdf === record.id}
                              className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed mr-2"
                            >
                              {downloadingPdf === record.id ? (
                                <>
                                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600 mr-1"></div>
                                  Generating...
                                </>
                              ) : (
                                <>
                                  <FileText className="h-3 w-3 mr-1" />
                                  PDF
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => deleteRecord(record.id!)}
                              disabled={deletingRecord === record.id}
                              className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {deletingRecord === record.id ? (
                                <>
                                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-600 mr-1"></div>
                                  Deleting...
                                </>
                              ) : (
                                <>
                                  <Trash2 className="h-3 w-3 mr-1" />
                                  Delete
                                </>
                              )}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                
                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-gray-700">
                        Page {currentPage} of {totalPages}
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => goToPage(currentPage - 1)}
                          disabled={currentPage === 1}
                          className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <ChevronLeft className="h-4 w-4 mr-1" />
                          Previous
                        </button>
                        
                        {/* Page numbers */}
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          const pageNum = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i
                          if (pageNum > totalPages) return null
                          return (
                            <button
                              key={pageNum}
                              onClick={() => goToPage(pageNum)}
                              className={`inline-flex items-center px-3 py-2 border text-sm font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                                pageNum === currentPage
                                  ? 'border-blue-500 bg-blue-50 text-blue-600'
                                  : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                              }`}
                            >
                              {pageNum}
                            </button>
                          )
                        })}
                        
                        <button
                          onClick={() => goToPage(currentPage + 1)}
                          disabled={currentPage === totalPages}
                          className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Next
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Empty State */}
            {!loading && totalRecords === 0 && (
              <div className="text-center py-12">
                <Users className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No consent records</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Consent records will appear here once users start submitting the form.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}