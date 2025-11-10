"use client"

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Clock, DollarSign, Calculator, FileText, AlertCircle } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { toast } from 'sonner'
import type { CashCount, ShiftData, ShiftClosingData } from '@/lib/pos-shift-manager'

interface CurrentShift {
  id: string
  terminalId: string
  userId: string
  openTime: string
  openingBalance: number
  status: 'OPEN' | 'CLOSED'
  notes?: string
  terminal: {
    code: string
    name: string
  }
  user: {
    name: string
    email: string
  }
}

export default function ShiftManagementPage() {
  const { user } = useAuth()
  const [currentShift, setCurrentShift] = useState<CurrentShift | null>(null)
  const [loading, setLoading] = useState(true)
  const [terminals, setTerminals] = useState([])
  const [selectedTerminal, setSelectedTerminal] = useState('')

  // Shift opening state
  const [openingBalance, setOpeningBalance] = useState('')
  const [openingNotes, setOpeningNotes] = useState('')
  const [cashCount, setCashCount] = useState<CashCount>({
    denomination2000: 0,
    denomination500: 0,
    denomination200: 0,
    denomination100: 0,
    denomination50: 0,
    denomination20: 0,
    denomination10: 0,
    denomination5: 0,
    denomination2: 0,
    denomination1: 0,
    coins: 0,
    total: 0
  })

  // Shift closing state
  const [closingBalance, setClosingBalance] = useState('')
  const [closingNotes, setClosingNotes] = useState('')
  const [actualCash, setActualCash] = useState('')
  const [closingCashCount, setClosingCashCount] = useState<CashCount>({
    denomination2000: 0,
    denomination500: 0,
    denomination200: 0,
    denomination100: 0,
    denomination50: 0,
    denomination20: 0,
    denomination10: 0,
    denomination5: 0,
    denomination2: 0,
    denomination1: 0,
    coins: 0,
    total: 0
  })

  useEffect(() => {
    fetchCurrentShift()
    fetchTerminals()
  }, [])

  const fetchCurrentShift = async () => {
    try {
      const response = await fetch('/api/pos/shifts/current')
      const data = await response.json()
      
      if (response.ok && data.shift) {
        setCurrentShift(data.shift)
        setSelectedTerminal(data.shift.terminalId)
      }
    } catch (error) {
      console.error('Error fetching current shift:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchTerminals = async () => {
    try {
      const response = await fetch('/api/pos/terminals')
      const data = await response.json()
      
      if (response.ok) {
        setTerminals(data.terminals || [])
      }
    } catch (error) {
      console.error('Error fetching terminals:', error)
    }
  }

  const calculateCashTotal = (count: CashCount): number => {
    return (
      count.denomination2000 * 2000 +
      count.denomination500 * 500 +
      count.denomination200 * 200 +
      count.denomination100 * 100 +
      count.denomination50 * 50 +
      count.denomination20 * 20 +
      count.denomination10 * 10 +
      count.denomination5 * 5 +
      count.denomination2 * 2 +
      count.denomination1 * 1 +
      count.coins
    )
  }

  const updateCashCount = (field: keyof CashCount, value: number, isClosing = false) => {
    const newCount = isClosing ? { ...closingCashCount } : { ...cashCount }
    newCount[field] = value
    newCount.total = calculateCashTotal(newCount)
    
    if (isClosing) {
      setClosingCashCount(newCount)
      setActualCash(newCount.total.toString())
    } else {
      setCashCount(newCount)
      setOpeningBalance(newCount.total.toString())
    }
  }

  const handleOpenShift = async () => {
    if (!selectedTerminal) {
      toast.error('Please select a terminal')
      return
    }

    if (!openingBalance || parseFloat(openingBalance) < 0) {
      toast.error('Please enter a valid opening balance')
      return
    }

    setLoading(true)
    try {
      const shiftData: ShiftData = {
        terminalId: selectedTerminal,
        userId: user?.id || '',
        openingBalance: parseFloat(openingBalance),
        initialCashCount: cashCount,
        notes: openingNotes
      }

      const response = await fetch('/api/pos/shifts/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(shiftData)
      })

      const data = await response.json()

      if (response.ok) {
        toast.success('Shift opened successfully')
        fetchCurrentShift()
        // Reset form
        setOpeningBalance('')
        setOpeningNotes('')
        setCashCount({
          denomination2000: 0, denomination500: 0, denomination200: 0, denomination100: 0,
          denomination50: 0, denomination20: 0, denomination10: 0, denomination5: 0,
          denomination2: 0, denomination1: 0, coins: 0, total: 0
        })
      } else {
        toast.error(data.error || 'Failed to open shift')
      }
    } catch (error) {
      toast.error('Error opening shift')
      console.error('Shift opening error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCloseShift = async () => {
    if (!currentShift) return

    if (!actualCash || parseFloat(actualCash) < 0) {
      toast.error('Please enter actual cash amount')
      return
    }

    setLoading(true)
    try {
      const expectedCash = currentShift.openingBalance // This would include + cash sales in real implementation
      const variance = parseFloat(actualCash) - expectedCash

      const closingData: ShiftClosingData = {
        closingBalance: parseFloat(actualCash),
        finalCashCount: closingCashCount,
        expectedCash,
        actualCash: parseFloat(actualCash),
        variance,
        notes: closingNotes
      }

      const response = await fetch('/api/pos/shifts/close', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          terminalId: currentShift.terminalId,
          ...closingData
        })
      })

      const data = await response.json()

      if (response.ok) {
        toast.success('Shift closed successfully')
        setCurrentShift(null)
        // Reset closing form
        setClosingBalance('')
        setClosingNotes('')
        setActualCash('')
        setClosingCashCount({
          denomination2000: 0, denomination500: 0, denomination200: 0, denomination100: 0,
          denomination50: 0, denomination20: 0, denomination10: 0, denomination5: 0,
          denomination2: 0, denomination1: 0, coins: 0, total: 0
        })
      } else {
        toast.error(data.error || 'Failed to close shift')
      }
    } catch (error) {
      toast.error('Error closing shift')
      console.error('Shift closing error:', error)
    } finally {
      setLoading(false)
    }
  }

  const generateZReport = async () => {
    if (!currentShift) return

    try {
      const response = await fetch(`/api/pos/shifts/${currentShift.id}/z-report`)
      const data = await response.json()

      if (response.ok) {
        // Open Z-Report in new window or download
        const printWindow = window.open('', '_blank')
        if (printWindow) {
          printWindow.document.write(`<pre>${data.report}</pre>`)
          printWindow.document.close()
          printWindow.print()
        }
      } else {
        toast.error('Failed to generate Z-Report')
      }
    } catch (error) {
      toast.error('Error generating Z-Report')
      console.error('Z-Report error:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading shift information...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Shift Management</h1>
        {currentShift && (
          <Badge variant={currentShift.status === 'OPEN' ? 'default' : 'secondary'}>
            Shift {currentShift.status}
          </Badge>
        )}
      </div>

      {/* Current Shift Status */}
      {currentShift ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Current Shift - {currentShift.terminal.name}
            </CardTitle>
            <CardDescription>
              Opened by {currentShift.user.name} at {new Date(currentShift.openTime).toLocaleString()}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label>Opening Balance</Label>
                <p className="text-2xl font-bold">₹{currentShift.openingBalance.toFixed(2)}</p>
              </div>
              <div>
                <Label>Shift Duration</Label>
                <p className="text-lg">
                  {Math.floor((new Date().getTime() - new Date(currentShift.openTime).getTime()) / (1000 * 60 * 60))}h{' '}
                  {Math.floor(((new Date().getTime() - new Date(currentShift.openTime).getTime()) % (1000 * 60 * 60)) / (1000 * 60))}m
                </p>
              </div>
              <div className="flex gap-2">
                <Button onClick={generateZReport} variant="outline" className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Z-Report
                </Button>
              </div>
            </div>
            
            {currentShift.notes && (
              <div className="mt-4">
                <Label>Notes</Label>
                <p className="text-sm text-gray-600">{currentShift.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No shift is currently open. Please open a shift to begin POS operations.
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue={currentShift ? "close" : "open"}>
        <TabsList>
          <TabsTrigger value="open" disabled={!!currentShift}>Open Shift</TabsTrigger>
          <TabsTrigger value="close" disabled={!currentShift}>Close Shift</TabsTrigger>
        </TabsList>

        <TabsContent value="open">
          <Card>
            <CardHeader>
              <CardTitle>Open New Shift</CardTitle>
              <CardDescription>
                Start a new POS shift with cash counting
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="terminal">Select Terminal</Label>
                  <select
                    id="terminal"
                    className="w-full p-2 border rounded-md"
                    value={selectedTerminal}
                    onChange={(e) => setSelectedTerminal(e.target.value)}
                  >
                    <option value="">Select a terminal...</option>
                    {terminals.map((terminal: any) => (
                      <option key={terminal.id} value={terminal.id}>
                        {terminal.name} ({terminal.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="openingBalance">Opening Balance</Label>
                  <Input
                    id="openingBalance"
                    type="number"
                    step="0.01"
                    value={openingBalance}
                    onChange={(e) => setOpeningBalance(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>

              {/* Cash Count Component */}
              <div>
                <Label>Cash Count</Label>
                <div className="border rounded-lg p-4 space-y-3">
                  <div className="grid grid-cols-4 gap-3">
                    {[
                      { label: '₹2000', field: 'denomination2000' as keyof CashCount },
                      { label: '₹500', field: 'denomination500' as keyof CashCount },
                      { label: '₹200', field: 'denomination200' as keyof CashCount },
                      { label: '₹100', field: 'denomination100' as keyof CashCount },
                      { label: '₹50', field: 'denomination50' as keyof CashCount },
                      { label: '₹20', field: 'denomination20' as keyof CashCount },
                      { label: '₹10', field: 'denomination10' as keyof CashCount },
                      { label: '₹5', field: 'denomination5' as keyof CashCount },
                      { label: '₹2', field: 'denomination2' as keyof CashCount },
                      { label: '₹1', field: 'denomination1' as keyof CashCount },
                      { label: 'Coins', field: 'coins' as keyof CashCount }
                    ].map(({ label, field }) => (
                      <div key={field}>
                        <Label className="text-sm">{label}</Label>
                        <Input
                          type="number"
                          min="0"
                          value={cashCount[field]}
                          onChange={(e) => updateCashCount(field, parseInt(e.target.value) || 0)}
                          className="h-8"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t">
                    <span className="font-medium">Total:</span>
                    <span className="text-xl font-bold">₹{cashCount.total.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="openingNotes">Notes (Optional)</Label>
                <Textarea
                  id="openingNotes"
                  value={openingNotes}
                  onChange={(e) => setOpeningNotes(e.target.value)}
                  placeholder="Any notes about opening the shift..."
                />
              </div>

              <Button 
                onClick={handleOpenShift} 
                disabled={loading || !selectedTerminal}
                className="w-full"
              >
                {loading ? 'Opening Shift...' : 'Open Shift'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="close">
          <Card>
            <CardHeader>
              <CardTitle>Close Current Shift</CardTitle>
              <CardDescription>
                Count cash and close the current shift
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Closing Cash Count */}
              <div>
                <Label>Final Cash Count</Label>
                <div className="border rounded-lg p-4 space-y-3">
                  <div className="grid grid-cols-4 gap-3">
                    {[
                      { label: '₹2000', field: 'denomination2000' as keyof CashCount },
                      { label: '₹500', field: 'denomination500' as keyof CashCount },
                      { label: '₹200', field: 'denomination200' as keyof CashCount },
                      { label: '₹100', field: 'denomination100' as keyof CashCount },
                      { label: '₹50', field: 'denomination50' as keyof CashCount },
                      { label: '₹20', field: 'denomination20' as keyof CashCount },
                      { label: '₹10', field: 'denomination10' as keyof CashCount },
                      { label: '₹5', field: 'denomination5' as keyof CashCount },
                      { label: '₹2', field: 'denomination2' as keyof CashCount },
                      { label: '₹1', field: 'denomination1' as keyof CashCount },
                      { label: 'Coins', field: 'coins' as keyof CashCount }
                    ].map(({ label, field }) => (
                      <div key={field}>
                        <Label className="text-sm">{label}</Label>
                        <Input
                          type="number"
                          min="0"
                          value={closingCashCount[field]}
                          onChange={(e) => updateCashCount(field, parseInt(e.target.value) || 0, true)}
                          className="h-8"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t">
                    <span className="font-medium">Total Cash:</span>
                    <span className="text-xl font-bold">₹{closingCashCount.total.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="actualCash">Actual Cash Amount</Label>
                  <Input
                    id="actualCash"
                    type="number"
                    step="0.01"
                    value={actualCash}
                    onChange={(e) => setActualCash(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label>Expected vs Actual</Label>
                  <div className="p-2 bg-gray-50 rounded">
                    <p className="text-sm">Expected: ₹{currentShift?.openingBalance.toFixed(2)}</p>
                    <p className="text-sm">Actual: ₹{parseFloat(actualCash || '0').toFixed(2)}</p>
                    <p className={`text-sm font-medium ${
                      parseFloat(actualCash || '0') - (currentShift?.openingBalance || 0) === 0 
                        ? 'text-green-600' 
                        : parseFloat(actualCash || '0') - (currentShift?.openingBalance || 0) > 0 
                        ? 'text-blue-600' 
                        : 'text-red-600'
                    }`}>
                      Variance: ₹{(parseFloat(actualCash || '0') - (currentShift?.openingBalance || 0)).toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="closingNotes">Closing Notes (Optional)</Label>
                <Textarea
                  id="closingNotes"
                  value={closingNotes}
                  onChange={(e) => setClosingNotes(e.target.value)}
                  placeholder="Any notes about closing the shift..."
                />
              </div>

              <Button 
                onClick={handleCloseShift} 
                disabled={loading || !actualCash}
                className="w-full"
                variant="destructive"
              >
                {loading ? 'Closing Shift...' : 'Close Shift'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}