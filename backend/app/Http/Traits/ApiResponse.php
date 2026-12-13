<?php

namespace App\Http\Traits;

use App\Models\Branch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

trait ApiResponse
{
    protected function success(mixed $data = null, string $message = 'Success', int $status = 200): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $data,
            'message' => $message,
        ], $status);
    }

    protected function error(string $message = 'Error', int $status = 400, mixed $data = null): JsonResponse
    {
        return response()->json([
            'success' => false,
            'data' => $data,
            'message' => $message,
        ], $status);
    }

    protected function resolveBranchFilter(Request $request): int|string|null
    {
        $branchId = $request->query('branch_id', $request->header('X-Branch-Id'));

        if ($branchId === null || $branchId === '' || $branchId === 'all') {
            return 'all';
        }

        return (int) $branchId;
    }

    protected function resolveTargetBranchId(Request $request, ?int $explicitBranchId = null): int
    {
        if ($explicitBranchId) {
            return $explicitBranchId;
        }

        $headerOrQuery = $request->input('branch_id', $request->query('branch_id', $request->header('X-Branch-Id')));
        if ($headerOrQuery && $headerOrQuery !== 'all') {
            return (int) $headerOrQuery;
        }

        return (int) Branch::query()->orderBy('id')->value('id');
    }
}
