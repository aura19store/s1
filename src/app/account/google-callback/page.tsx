"use client";

import { useEffect, useState } from "react";

export default function GoogleCallbackPage(){
  const [message,setMessage]=useState("جاري تسجيل الدخول...");
  useEffect(()=>{
    const run=async()=>{
      try{
        const res=await fetch("/api/store/customer/auth/google/callback"+window.location.search,{method:"GET",credentials:"include",cache:"no-store"});
        if(!res.ok)throw new Error("Google sign in failed");
        window.location.assign("/");
      }catch{
        setMessage("تعذر تسجيل الدخول عبر Google. حاول مرة أخرى.");
      }
    };
    void run();
  },[]);
  return <main dir="rtl" style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:"20px",textAlign:"center"}}><p>{message}</p></main>;
}
