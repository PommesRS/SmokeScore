import React, { useEffect, useState } from 'react'
import { useTheme, Stack, Box, Typography, LinearProgress, IconButton, Button } from '@mui/material'
import { Fastfood, Shower, ElectricBolt, Mood, ChevronLeft, ChevronRight } from '@mui/icons-material'
import { useUserData } from '../../context/userData'
import { useUserInventory } from '../../context/userInventory'
import { useUserAuth } from '../../context/userAuthConfig'
import { items } from '../Collectables/items'
import PetComponent from './PetComponent'
import { runTransaction, doc, collection, query, where, addDoc, setDoc, serverTimestamp, getDocs, getDoc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../../firebase'
import { useNavigate } from 'react-router-dom'


export const TopValueBar = ({value, icon}) => {

    return(
        <Stack direction={'row'} alignItems={'center'} position={'relative'} flex={1}>
            {icon}
            <LinearProgress sx={{height: 17, borderRadius: 1000, width: '100%'}} variant='determinate' value={value}/>
            <Typography position={'absolute'} top={'50%'} sx={{transform: 'translate(-25% , -50%)'}} fontSize={'12px'} left={'50%'} fontWeight={'bold'}>
                {value}/100
            </Typography>
        </Stack>
    )
}

const PetMain = () => {
    const navigate = useNavigate()
    const {userData} = useUserData()
    const { user } = useUserAuth()
    const theme = useTheme()
    const {getItemByType, addItem, inventory} = useUserInventory()
    const [food, setFood] = useState(new Map())
    const [consumableItemKey, setConsumableItemKey] = useState("pet_food_salad")

    useEffect(() => {
        if(!inventory) return
        var data = getItemByType('pet_food')
        setFood(data)
        console.log(data)
    }, [inventory])

    function clamp(value,min,max) {
        return Math.min(Math.max(value, min), max)
    }

    const feed_pet = async (id) => {

        if(typeof userData.pet.needs === 'undefined') return
        if(userData.pet.needs.hunger >= 100) return

        const item = items.find(x => x.id === id)
        
        var docRef = doc(db, 'Users', user.uid)
        console.log(id)
        addItem(id, food.get(id) - 1)
        await updateDoc(docRef, {
            "pet.needs.hunger": clamp(userData.pet.needs.hunger + item.saturation, 0,100),
            "pet.stats.fed": increment(1)
        })

    }

    const nextConsumableItem = () => {
        const keys = Array.from(food.keys())
        const index = keys.indexOf(consumableItemKey)
        if (index + 1 >= food.size ) return
        const nextKey = keys[index + 1]
        setConsumableItemKey(nextKey)
    }

    const prevConsumableItem = () => {
        const keys = Array.from(food.keys())
        const index = keys.indexOf(consumableItemKey)
        if (index === 0) return
        const nextKey = keys[index  - 1]
        setConsumableItemKey(nextKey)
    }

    return (
        <Box width={'100%'} minHeight={'100vh'} maxHeight={'100%'} display={'flex'} justifyItems={'center'} className={`${userData?.equipSlots?.equippedBackground || ''} assetBg`} bgcolor={typeof userData?.equipSlots?.equippedBackground === 'undefined' ? theme.palette.background.paper : 'rgba(0, 0, 0, 0.5)'} py={11} px={2}>
            <Stack minHeight={'100%'} width={'100%'} gap={2}>

                {/* need value progress bars */}
                <Box mb={0}>
                    <Stack direction={'row'} gap={1}>
                        <TopValueBar value={userData.pet.needs.hunger} icon={<Fastfood fontSize='medium'/>}/>
                        <TopValueBar value={userData.pet.needs.cleanliness} icon={<Shower fontSize='medium'/>}/>
                    </Stack>
                    <Stack direction={'row'} gap={1}>
                        <TopValueBar value={userData.pet.needs.energy} icon={<ElectricBolt fontSize='medium'/>}/>
                        <TopValueBar value={userData.pet.needs.fun} icon={<Mood fontSize='medium'/>}/>
                    </Stack>
                </Box>


                {/* drawing the pet */}
                <PetComponent isBox={false} height={300} chain={userData.pet.bluePrint.chain} eyes={userData.pet.bluePrint.eyes} mouth={userData.pet.bluePrint.mouth} glasses={userData.pet.bluePrint.glasses} base={userData.pet.bluePrint.base}/>
                {/* bottom item changer */}
                <Stack alignItems={'center'} justifyContent={'center'} direction={'row'} gap={5}>
                    <IconButton sx={{":focus": {outline: 'none'}}} onClick={prevConsumableItem}>
                        <ChevronLeft fontSize='large'/>
                    </IconButton>
                    <Box position={'relative'} width={'110px'}>
                        <label htmlFor={consumableItemKey}>
                            {items.find(x => x.id === consumableItemKey)?.icon({size: '100px'})}
                        </label>
                        <button id={consumableItemKey} style={{display: 'none'}} onClick={() => feed_pet(consumableItemKey)}/>
                        <Typography position={'absolute'} fontWeight={'bold'} fontSize={'20px'} top={0} right={-5} sx={{'rotate': '10deg'}} color={theme.palette.success.main}>
                            +{items.find(x => x.id === consumableItemKey).saturation}%
                        </Typography>
                        <Typography position={'absolute'} fontWeight={'bold'} fontSize={'30px'} bottom={0} right={0}>{food.get(consumableItemKey)}</Typography>
                    </Box>
                    <IconButton sx={{":focus": {outline: 'none'}}} onClick={nextConsumableItem}>
                        <ChevronRight fontSize='large'/>
                    </IconButton>
                </Stack>
                <Button sx={{":focus": {outline: 'none'}}} variant='contained' onClick={()=> {navigate('/petwardrobe')}}>Gaderobe</Button>
            </Stack>
        </Box>
    )
}

export default PetMain