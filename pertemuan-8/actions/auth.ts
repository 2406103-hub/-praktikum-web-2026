"use server"

import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"

// REGISTER ACTION
export async function registerAction(
    prevState: { error?: string } | undefined,
    formData: FormData
) {
    const name = formData.get("name") as string
    const email = formData.get("email") as string
    const password = formData.get("password") as string

    if (!name || !email || !password) {
        return {
            error: "Semua data harus diisi"
        }
    }

    if (password.length < 6) {
        return {
            error: "Password minimal 6 karakter!"
        }
    }

    const existUser = await prisma.user.findUnique({
        where: {
            email: email
        }
    })

    if (existUser) {
        return {
            error: "Email sudah digunakan, silahkan gunakan email lain!"
        }
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    await prisma.user.create({
        data: {
            name: name,
            email: email,
            password: hashedPassword
        }
    })

    redirect("/login")
}


// LOGIN ACTION
export async function loginAction(
    prevState: { error?: string } | undefined,
    formData: FormData
) {
    const email = formData.get("email") as string
    const password = formData.get("password") as string

    if (!email || !password) {
        return {
            error: "Semua data harus diisi"
        }
    }

    const user = await prisma.user.findUnique({
        where: {
            email: email
        }
    })

    if (!user) {
        return {
            error: "Email tidak ditemukan, silahkan daftar terlebih dahulu!"
        }
    }

    const isMatch = await bcrypt.compare(password, user.password)

    if (!isMatch) {
        return {
            error: "Password salah, silahkan coba lagi!"
        }
    }

    const sessionPayload = JSON.stringify({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        loginAt: new Date().toISOString()
    })

    const cookieStore = await cookies()

    cookieStore.set("Praktikum_Session", sessionPayload, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24,
        path: "/"
    })

    redirect("/dashboard")
}

export async function logoutAction() {
    const cookieStore = await cookies()
    cookieStore.delete("Praktikum_Session")
    redirect("/login")
}