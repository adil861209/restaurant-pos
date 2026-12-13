<?php

use App\Http\Controllers\Api\BranchController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    return response()->json([
        'success' => true,
        'data' => ['status' => 'ok'],
        'message' => 'API is healthy.',
    ]);
});

Route::get('/branches', [BranchController::class, 'index']);

Route::get('/user', function (Request $request) {
    return response()->json([
        'success' => true,
        'data' => $request->user(),
        'message' => 'Authenticated user retrieved.',
    ]);
})->middleware('auth:sanctum');
