import { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
  signInWithRedirect
} from "firebase/auth";
import { auth } from "../firebase";
import { db } from "../firebase";
import { doc, setDoc, query, collection, getDoc, onSnapshot, updateDoc, Timestamp } from "@firebase/firestore";
import { useAppTheme } from '../components/Settings/ThemeProviderCustom'
import { useUserAuth } from "./userAuthConfig";


const userDataContext = createContext();

export function UserDataContextProvider({ children }) {
    const [userData, setUserData] = useState(null)
    const { user } = useUserAuth();

    useEffect(() => {
        if(!user) return;

        const ref = doc(db, 'Users', user.uid)
        
        const unsubscribe = onSnapshot(ref, async (snapshot) => {
            if (snapshot.exists()) {
            const data = snapshot.data()
            setUserData(data)
            }
        });

        return () => unsubscribe(); 
    }, [user]);

    //check if database is on newet version, if not update neccessary field values
    useEffect(() => {
        if(userData == null) return

        
        if(userData?.currentAppVersion !== "1.7") return
        if(typeof userData.pet === 'undefined') return;
        if(typeof userData.pet?.needs !== 'undefined') return;
        
        const ref = doc(db, 'Users', user.uid)
        
        updateDoc(ref, {
            "pet.needs": {
                "hunger": 100,
                "energy": 100,
                "cleanliness": 100,
                "fun": 100
            },
            "pet.stats": {
                "fed": 0,
                "cleaned": 0,
                "playedWith": 0
            },
            "pet.lastUpdated": Timestamp.now() 
        })

    }, [userData])

    return (
        <userDataContext.Provider value={{ userData }}>
            {children}
        </userDataContext.Provider>
    );
}

export function useUserData() {
  return useContext(userDataContext);
}