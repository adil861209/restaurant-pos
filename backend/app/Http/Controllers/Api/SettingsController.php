<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponse;
use App\Models\Branch;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class SettingsController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $branchId = $this->resolveTargetBranchId($request);
        $branch = Branch::findOrFail($branchId);
        $setting = Setting::firstOrCreate(
            ['branch_id' => $branch->id],
            [
                'tax_name' => 'VAT / GST',
                'tax_rate' => 8.5,
                'service_charge' => 5.0,
                'delivery_charge' => 3.0,
                'printer_config_json' => [
                    'connection' => 'USB / LAN (80mm Thermal)',
                    'receipt_printer_ip' => '192.168.1.100',
                    'kitchen_printer_ip' => '192.168.1.101',
                    'auto_print_receipt' => true,
                    'auto_print_kot' => true,
                    'print_duplicate_cash' => false,
                    'header_text' => 'WELCOME TO PLATEOPS',
                    'footer_text' => 'Thank you for dining with us!',
                ],
                'digital_account_details_json' => [
                    'account_name' => 'PlateOps ' . $branch->name,
                    'account_number' => '8801-4490-2210',
                    'bank_routing' => '021000021',
                    'merchant_id' => 'MERCH-00' . $branch->id,
                    'upi_enabled' => true,
                    'card_enabled' => true,
                    'wallet_enabled' => true,
                ],
            ]
        );

        return $this->success([
            'branch' => $branch,
            'setting' => $setting,
        ], 'Settings loaded successfully.');
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'branch' => ['sometimes', 'array'],
            'branch.name' => ['sometimes', 'required', 'string', 'max:150'],
            'branch.address' => ['sometimes', 'required', 'string', 'max:255'],
            'branch.phone' => ['sometimes', 'required', 'string', 'max:32'],
            'branch.operating_hours' => ['nullable', 'string', 'max:120'],
            'branch.status' => ['sometimes', 'in:active,inactive'],
            'setting' => ['sometimes', 'array'],
            'setting.tax_name' => ['nullable', 'string', 'max:64'],
            'setting.tax_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'setting.service_charge' => ['nullable', 'numeric', 'min:0'],
            'setting.delivery_charge' => ['nullable', 'numeric', 'min:0'],
            'setting.printer_config_json' => ['nullable', 'array'],
            'setting.digital_account_details_json' => ['nullable', 'array'],
            'setting.qr_code_url' => ['nullable', 'string', 'max:1000'],
        ]);

        $branchId = $this->resolveTargetBranchId($request, $validated['branch_id'] ?? null);
        $branch = Branch::findOrFail($branchId);

        if (!empty($validated['branch'])) {
            $branch->update($validated['branch']);
        }

        $setting = Setting::firstOrCreate(['branch_id' => $branch->id]);
        if (!empty($validated['setting'])) {
            $setting->update($validated['setting']);
        }

        return $this->success([
            'branch' => $branch->fresh(),
            'setting' => $setting->fresh(),
        ], 'Branch settings saved successfully.');
    }

    public function uploadQr(Request $request): JsonResponse
    {
        $request->validate([
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'qr_image' => ['required', 'image', 'max:2048'],
        ]);

        $branchId = $this->resolveTargetBranchId($request, $request->input('branch_id'));
        $path = $request->file('qr_image')->store('qr-codes', 'public');
        $url = Storage::disk('public')->url($path);

        $setting = Setting::updateOrCreate(
            ['branch_id' => $branchId],
            ['qr_code_url' => $url]
        );

        return $this->success([
            'qr_code_url' => $url,
            'setting' => $setting,
        ], 'QR code uploaded successfully.');
    }
}
