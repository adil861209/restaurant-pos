<?php

use App\Http\Controllers\Api\BranchController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DealController;
use App\Http\Controllers\Api\ExpenseController;
use App\Http\Controllers\Api\InventoryController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\StaffController;
use App\Http\Controllers\Api\SupplierController;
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

// Dev A: Products & Catalog
Route::get('/categories', [CategoryController::class, 'index']);
Route::post('/categories', [CategoryController::class, 'store']);
Route::put('/categories/{category}', [CategoryController::class, 'update']);
Route::delete('/categories/{category}', [CategoryController::class, 'destroy']);

Route::get('/products', [ProductController::class, 'index']);
Route::post('/products', [ProductController::class, 'store']);
Route::put('/products/{product}', [ProductController::class, 'update']);
Route::patch('/products/{product}/toggle-active', [ProductController::class, 'toggleActive']);
Route::delete('/products/{product}', [ProductController::class, 'destroy']);

Route::get('/addons', [ProductController::class, 'addons']);
Route::post('/addons', [ProductController::class, 'storeAddon']);
Route::delete('/addons/{addon}', [ProductController::class, 'destroyAddon']);

// Dev A: Inventory & Recipe Engine
Route::get('/inventory', [InventoryController::class, 'index']);
Route::post('/inventory/auto-toggle', [InventoryController::class, 'toggleAutoInventory']);
Route::post('/ingredients', [InventoryController::class, 'storeIngredient']);
Route::put('/ingredients/{ingredient}', [InventoryController::class, 'updateIngredient']);
Route::delete('/ingredients/{ingredient}', [InventoryController::class, 'destroyIngredient']);
Route::put('/recipes/{variation}', [InventoryController::class, 'saveRecipe']);

// Dev A: Deals & Promotions
Route::get('/deals', [DealController::class, 'index']);
Route::post('/deals', [DealController::class, 'store']);
Route::put('/deals/{deal}', [DealController::class, 'update']);
Route::patch('/deals/{deal}/toggle-active', [DealController::class, 'toggleActive']);
Route::delete('/deals/{deal}', [DealController::class, 'destroy']);

// Dev A: POS Terminal & Orders
Route::get('/pos/bootstrap', [OrderController::class, 'posBootstrap']);
Route::get('/orders', [OrderController::class, 'index']);
Route::post('/orders', [OrderController::class, 'store']);

// Dev B: Dashboard & Analytics
Route::get('/dashboard', [DashboardController::class, 'index']);

// Dev B: Suppliers & Khata Ledger
Route::get('/suppliers', [SupplierController::class, 'index']);
Route::post('/suppliers', [SupplierController::class, 'store']);
Route::post('/suppliers/{supplier}/purchases', [SupplierController::class, 'recordPurchase']);
Route::post('/suppliers/{supplier}/payments', [SupplierController::class, 'recordPayment']);

// Dev B: Expenses Tracking
Route::get('/expenses', [ExpenseController::class, 'index']);
Route::post('/expenses', [ExpenseController::class, 'store']);
Route::delete('/expenses/{expense}', [ExpenseController::class, 'destroy']);

// Dev B: Staff & Salaries
Route::get('/staff', [StaffController::class, 'index']);
Route::post('/staff', [StaffController::class, 'store']);
Route::post('/staff/{staff}/attendance', [StaffController::class, 'recordAttendance']);
Route::post('/staff/{staff}/approve-payroll', [StaffController::class, 'approvePayroll']);

// Dev B: Settings & Configuration
Route::get('/settings', [SettingsController::class, 'index']);
Route::put('/settings', [SettingsController::class, 'update']);
Route::post('/settings/qr', [SettingsController::class, 'uploadQr']);

Route::get('/user', function (Request $request) {
    return response()->json([
        'success' => true,
        'data' => $request->user(),
        'message' => 'Authenticated user retrieved.',
    ]);
})->middleware('auth:sanctum');
