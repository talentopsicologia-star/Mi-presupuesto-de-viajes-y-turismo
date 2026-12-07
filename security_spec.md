# Especificación de Seguridad Firestore (`security_spec.md`)

## 1. Invariantes de Datos
1. **Aislamiento total por cuenta:** Todo documento bajo `/users/{userId}`, `/users/{userId}/expenses/{expenseId}` y `/users/{userId}/incomes/{incomeId}` solo puede ser leído o modificado por el usuario autenticado cuyo `request.auth.uid == userId` (nunca anónimo).
2. **Integridad de propiedad e inmutabilidad:** `ownerId` debe coincidir exactamente con `request.auth.uid` y con `{userId}`, y tanto `ownerId` como `createdAt` son inmutables tras la creación.
3. **Integridad referencial padre-hijo:** No se puede crear ni actualizar un gasto o ingreso si no existe el documento padre `/users/{userId}` con `ownerId == request.auth.uid`.
4. **Integridad temporal del servidor:** `createdAt` en `create` y `updatedAt` en `create`/`update` deben igualar `request.time`.
5. **Validación estricta de esquema y límites:** Todos los campos usan `hasAll`/`hasOnly` en `create`, `affectedKeys().hasOnly(...)` por acción en `update`, tipos estrictos, enumeraciones exactas de categoría/medio de pago, patrón ISO `^\d{4}-\d{2}-\d{2}$` y longitudes máximas sincronizadas con `firebase-blueprint.json`.

## 2. Los "Dirty Dozen" Payloads (12 casos que deben ser rechazados con PERMISSION_DENIED)
1. **Lectura o escritura no autenticada** (`request.auth == null`) en `/users/{userId}` o subcolecciones.
2. **Acceso de usuario anónimo** (`sign_in_provider == 'anonymous'`) intentando crear perfil o gastos.
3. **Acceso cruzado entre cuentas (IDOR):** Usuario `uidA` intentando leer, listar o escribir en `/users/uidB/expenses/{expenseId}`.
4. **Suplantación de `ownerId` en creación:** Usuario `uidA` enviando `ownerId: "uidB"` dentro de `/users/uidA/expenses/exp1`.
5. **Shadow Update (campo fantasma):** Inyección de campo extra no permitido (ej. `isAdmin: true` o `extraFlag: 1`) en `create` o `update`.
6. **Gasto huérfano sin perfil padre:** Crear un documento en `/users/uidA/expenses/exp1` antes de que exista `/users/uidA`.
7. **Mutación de campo inmutable (`ownerId` o `createdAt`)** durante un `update`.
8. **Falsificación de timestamp (`createdAt` o `updatedAt` != `request.time`)** enviando una fecha manual del cliente.
9. **ID Poisoning en ruta:** Intentar crear `/users/uidA/expenses/bad$id!...` o un ID mayor a 128 caracteres.
10. **Value Poisoning en monto o longitud:** Enviar `amount: -500`, `amount: "50000"`, `monthlyBudget: -1` o `description` de > 120 caracteres.
11. **Categoría o fecha inválida:** Enviar `category: "Casino"` o `isoDate: "22/11/2026"` fuera del formato `YYYY-MM-DD`.
12. **Mutación indebida de `budgetConfigured`:** Intentar revertir `budgetConfigured` a `false` o enviar campos fuera de la acción permitida en `update`.
