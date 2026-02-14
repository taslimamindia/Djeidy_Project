import { getJson, patchJson, deleteJson, postJson } from '../api';

export interface Role {
    id: number;
    name: string;
    description: string | null;
}

export interface User {
    id: number;
    email: string;
    username: string;
    firstname: string;
    lastname: string;
    is_active: boolean;
    is_superuser: boolean;
    is_verified: boolean;
    is_first_login?: boolean;
    roles: Role[];
}

export interface UserFilter {
    username?: string;
    firstname?: string;
    lastname?: string;
    email?: string;
    is_active?: boolean;
    is_superuser?: boolean;
    role_name?: string;
}

export interface NewUserData {
    email: string;
    username: string;
    password: string;
    firstname: string;
    lastname: string;
    is_active?: boolean;
    is_superuser?: boolean;
    is_first_login?: boolean;
    role_ids?: number[];
}

export const getAllUsers = (filters?: UserFilter) => 
    getJson<User[]>('/users/', { query: filters as Record<string, string | number | boolean | null | undefined> });

export const getUser = (id: number) => getJson<User>(`/users/${id}`);

export const createUser = (data: NewUserData) => postJson<User>('/auth/register', data);

export const updateUser = (id: number, data: Partial<User>) => patchJson<User>(`/users/${id}`, data);

export const deleteUser = (id: number) => deleteJson<void>(`/users/${id}`);

export const getAllRoles = () => getJson<Role[]>('/roles/');

export const createRole = (data: { name: string; description?: string }) => postJson<Role>('/roles/', data);

export const updateRole = (id: number, data: { name?: string; description?: string }) => patchJson<Role>(`/roles/${id}`, data);

export const deleteRole = (id: number) => deleteJson<void>(`/roles/${id}`);

export const assignRole = (userId: number, roleId: number) => postJson<{ message: string }>(`/roles/assign/${userId}/${roleId}`, {});

export const unassignRole = (userId: number, roleId: number) => deleteJson<{ message: string }>(`/roles/unassign/${userId}/${roleId}`);
