<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponse;
use App\Models\Branch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BranchController extends Controller
{
    use ApiResponse;

    /**
     * List active branches (supports ?branch_id= filtering per API contract).
     */
    public function index(Request $request): JsonResponse
    {
        $branchId = $request->query('branch_id', $request->header('X-Branch-Id'));

        $query = Branch::query()->orderBy('id');

        if ($branchId && $branchId !== 'all') {
            $query->where('id', (int) $branchId);
        }

        return $this->success(
            $query->get(['id', 'name', 'address', 'phone', 'operating_hours', 'status']),
            'Branches retrieved successfully.'
        );
    }
}
